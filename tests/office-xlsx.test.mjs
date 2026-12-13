import test from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate';
import { loadTsModule } from './helpers/load-ts.mjs';
const { createFileRouter } = await loadTsModule('src/core/file-router.ts');
const { runFileWorker } = await loadTsModule('src/core/file-worker.ts');
const { readXlsx, writeXlsx } = await loadTsModule('src/office/xlsx.ts');
const { blankWorkbook } = await loadTsModule('src/office/schema.ts');
function fixture() {
  const data = blankWorkbook('sample', 'fixture');
  data.sheets['sheet-1'].cellData = { 0: { 0: { v: '=literal & <text>\n', t: 1 }, 1: { v: 5, f: '=2+3', t: 2 } } };
  data.sheetOrder.push('two');
  data.sheets.two = { id: 'two', name: '第二页 & "', rowCount: 50000, columnCount: 256, cellData: { 49999: { 255: { v: 0, t: 3 } } } };
  return data;
}
const path = 'xl/worksheets/sheet1.xml';
function patch(xml, extra = {}) {
  const parts = unzipSync(writeXlsx(fixture()));
  parts[path] = strToU8(xml);
  return zipSync({ ...parts, ...extra });
}
test('router checks duplicates, size and cancellation before delivering a preview', async () => {
  let reads = 0;
  const route = { extensions: ['.xlsx'], maxBytes: 2, async read() { reads++; return 1; } };
  assert.throws(() => createFileRouter([route, route]), /重复/);
  const router = createFileRouter([route]);
  await assert.rejects(router.preview(new File(['123'], 'a.xlsx')), /超过/);
  await assert.rejects(router.preview(new File([], 'a.xlsm')), /不支持/);
  assert.equal(reads, 0);
  const ctrl = new AbortController();
  const preview = router.preview(new File([], 'S.XLSX'), ctrl.signal); ctrl.abort();
  await assert.rejects(preview, { name: 'AbortError' });
  assert.equal(reads, 1);
});
test('worker terminates on cancellation, timeout, failure and success', async () => {
  let stops = 0;
  const worker = { postMessage() {}, terminate() { stops++; } };
  const ctrl = new AbortController();
  const start = (signal = new AbortController().signal) => runFileWorker(() => worker, {}, [], signal, 10);
  const job = start(ctrl.signal); ctrl.abort(); await assert.rejects(job, { name: 'AbortError' });
  await assert.rejects(start(), /超时/);
  const failed = start(); worker.onmessage({ data: { error: 'fixture' } }); await assert.rejects(failed, /fixture/);
  const ok = start(); worker.onmessage({ data: { result: 42 } }); assert.equal(await ok, 42);
  assert.equal(stops, 4);
});
test('XLSX values roundtrip stays sparse, preserves types and never writes executable formulas', () => {
  const input = fixture(), bytes = writeXlsx(input);
  assert.doesNotMatch(strFromU8(unzipSync(bytes)[path]), /<f[ >]/);
  const { data } = readXlsx(bytes, 'copy');
  const cells = data.sheets['sheet-1'].cellData[0];
  assert.deepEqual(cells[0], input.sheets['sheet-1'].cellData[0][0]);
  assert.deepEqual(cells[1], { v: 5, t: 2 });
  assert.equal(data.sheets['sheet-2'].name, input.sheets.two.name);
  assert.deepEqual(data.sheets['sheet-2'].cellData, input.sheets.two.cellData);
  assert.equal(input.sheets['sheet-1'].cellData[0][1].f, '=2+3');
});
test('shared strings, rich runs and cached formula results become inert values', () => {
  const bytes = patch('<worksheet><sheetData><row><c r="A1" t="s"><v>0</v></c><c r="B1"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>', {
    'xl/sharedStrings.xml': strToU8('<sst><si><r><t>=A</t></r><r><t>1</t></r></si></sst>')
  });
  const result = readXlsx(bytes, 'sample');
  assert.equal(result.formulas, 1);
  assert.deepEqual(result.data.sheets['sheet-1'].cellData[0], { 0: { t: 1, v: '=A1' }, 1: { t: 2, v: 2 } });
});
test('corrupt, macro, DTD, uncached and oversized inputs fail without partial output', () => {
  for (const content of ['<worksheet><c r="A1"><f>2+3</f></c></worksheet>', '<!DOCTYPE worksheet><worksheet/>', '<worksheet><c r="XFD1"><v>1</v></c></worksheet>']) {
    assert.throws(() => readXlsx(patch(content), 'test'), /XLSX/);
  }
  assert.throws(() => readXlsx(patch('<worksheet/>', { 'xl/vbaProject.bin': new Uint8Array() }), 'test'), /XLSX/);
  for (const field of [16, 24]) {
    const bytes = writeXlsx(fixture());
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    const dir = view.getUint32(bytes.length - 6, true);
    view.setUint32(dir + field, 1, true);
    assert.throws(() => readXlsx(bytes, 'bad'), /XLSX/);
  }
  const data = fixture(); delete data.sheets['sheet-1'].cellData[0][1].v;
  assert.throws(() => writeXlsx(data), /尚未计算/);
});

test('empty worksheets and empty strings roundtrip and parse across inlineStr, str, and sharedStrings', () => {
  const emptyBook = blankWorkbook('empty', '空表');
  const roundtrip = readXlsx(writeXlsx(emptyBook), '空表');
  assert.deepEqual(roundtrip.data.sheets['sheet-1'].cellData, {});
  assert.equal(roundtrip.formulas, 0);

  const strBook = blankWorkbook('empty-str', '空字符串');
  strBook.sheets['sheet-1'].cellData = { 0: { 0: { t: 1, v: '' }, 1: { t: 1, v: 'non-empty' } } };
  const strRoundtrip = readXlsx(writeXlsx(strBook), '空字符串');
  assert.deepEqual(strRoundtrip.data.sheets['sheet-1'].cellData[0], { 0: { t: 1, v: '' }, 1: { t: 1, v: 'non-empty' } });

  const parts = unzipSync(writeXlsx(fixture()));
  parts['xl/worksheets/sheet1.xml'] = strToU8(
    '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t/></is></c><c r="B1" t="str"><v/></c><c r="C1" t="s"><v>0</v></c><c r="D1" t="n"/></row></sheetData></worksheet>'
  );
  parts['xl/worksheets/sheet2.xml'] = strToU8('<worksheet><sheetData/></worksheet>');
  parts['xl/sharedStrings.xml'] = strToU8('<sst><si><t/></si></sst>');
  const parsed = readXlsx(zipSync(parts), 'mixed');
  assert.deepEqual(parsed.data.sheets['sheet-1'].cellData[0], {
    0: { t: 1, v: '' },
    1: { t: 1, v: '' },
    2: { t: 1, v: '' },
  });
  assert.deepEqual(parsed.data.sheets['sheet-2'].cellData, {});

  parts['xl/worksheets/sheet1.xml'] = strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>9</v></c></row></sheetData></worksheet>');
  assert.throws(() => readXlsx(zipSync(parts), 'bad-sst'), /XLSX/);
});

test('same cell address across sheets stays isolated while duplicate address on one sheet fails', () => {
  const two = blankWorkbook('cross-sheet', '跨表重复地址');
  two.sheets['sheet-1'].cellData = { 0: { 0: { t: 1, v: '表一 A1' }, 1: { t: 2, v: 10 } } };
  two.sheetOrder.push('sheet-2');
  two.sheets['sheet-2'] = { id: 'sheet-2', name: '第二页', rowCount: 1000, columnCount: 26, cellData: { 0: { 0: { t: 1, v: '表二 A1' }, 1: { t: 2, v: 20 } } } };
  const parsed = readXlsx(writeXlsx(two), '跨表');
  assert.deepEqual(parsed.data.sheets['sheet-1'].cellData[0], { 0: { t: 1, v: '表一 A1' }, 1: { t: 2, v: 10 } });
  assert.deepEqual(parsed.data.sheets['sheet-2'].cellData[0], { 0: { t: 1, v: '表二 A1' }, 1: { t: 2, v: 20 } });

  assert.throws(
    () => readXlsx(patch('<worksheet><sheetData><row r="1"><c r="A1"><v>1</v></c><c r="A1"><v>2</v></c></row></sheetData></worksheet>'), 'dup'),
    /越界或重复/
  );
});

test('error cells import cached error strings while uncached error formulas and unknown types fail', () => {
  const okBytes = patch(
    '<worksheet><sheetData><row r="1"><c r="A1" t="e"><v>#DIV/0!</v></c><c r="B1" t="e"><f>1/0</f><v>#VALUE!</v></c></row></sheetData></worksheet>'
  );
  const res = readXlsx(okBytes, 'errors');
  assert.equal(res.formulas, 1);
  assert.deepEqual(res.data.sheets['sheet-1'].cellData[0], {
    0: { t: 1, v: '#DIV/0!' },
    1: { t: 1, v: '#VALUE!' },
  });

  assert.throws(
    () => readXlsx(patch('<worksheet><sheetData><row r="1"><c r="A1" t="e"><f>1/0</f></c></row></sheetData></worksheet>'), 'uncached-err'),
    /缺少缓存结果/
  );
  assert.throws(
    () => readXlsx(patch('<worksheet><sheetData><row r="1"><c r="A1" t="z"><v>bad</v></c></row></sheetData></worksheet>'), 'bad-type'),
    /类型或数值无效/
  );
});

test('corrupted relationships fail safely without partial output', () => {
  const base = unzipSync(writeXlsx(fixture()));
  const withoutRels = { ...base };
  delete withoutRels['xl/_rels/workbook.xml.rels'];
  assert.throws(() => readXlsx(zipSync(withoutRels), 'missing-rels'), /缺少部件/);

  const relNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet';
  const pkgNs = 'http://schemas.openxmlformats.org/package/2006/relationships';
  for (const relXml of [
    `<Relationships xmlns="${pkgNs}"><Relationship Id="rId1" Type="${relNs}" Target="https://evil.example/sheet.xml" TargetMode="External"/></Relationships>`,
    `<Relationships xmlns="${pkgNs}"><Relationship Id="rId1" Type="${relNs}" Target="../sharedStrings.xml"/></Relationships>`,
    `<Relationships xmlns="${pkgNs}"><Relationship Id="rId1" Type="${relNs}" Target="worksheets/sheet1.xml"/><Relationship Id="rId1" Type="${relNs}" Target="worksheets/sheet2.xml"/></Relationships>`,
    `<Relationships xmlns="${pkgNs}"><Relationship Id="rId99" Type="${relNs}" Target="worksheets/sheet1.xml"/></Relationships>`,
    `<WrongRoot/>`,
  ]) {
    const broken = { ...base, 'xl/_rels/workbook.xml.rels': strToU8(relXml) };
    assert.throws(() => readXlsx(zipSync(broken), 'broken-rels'), /XLSX/);
  }
});

test('workbook sheet count boundary accepts 16 sheets and rejects 17 sheets', () => {
  const makeMultiSheetBook = count => {
    const book = blankWorkbook('sheets-boundary', '多表边界');
    book.sheetOrder = [];
    book.sheets = {};
    for (let i = 1; i <= count; i++) {
      const id = `sheet-${i}`;
      book.sheetOrder.push(id);
      book.sheets[id] = { id, name: `工作表${i}`, rowCount: 1000, columnCount: 26, cellData: { 0: { 0: { t: 2, v: i } } } };
    }
    return book;
  };

  const sixteen = readXlsx(writeXlsx(makeMultiSheetBook(16)), '16-sheets');
  assert.equal(sixteen.data.sheetOrder.length, 16);
  assert.deepEqual(sixteen.data.sheets['sheet-16'].cellData[0][0], { t: 2, v: 16 });

  assert.throws(() => writeXlsx(makeMultiSheetBook(17)), /格式无效/);

  const mainNs = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const pkgNs = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const files = {
    '_rels/.rels': strToU8(`<Relationships xmlns="${pkgNs}"><Relationship Id="rId1" Type="${relNs}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
  };
  let sheets = '', links = '', types = '';
  for (let i = 1; i <= 17; i++) {
    const pathName = `worksheets/sheet${i}.xml`;
    sheets += `<sheet name="S${i}" sheetId="${i}" r:id="rId${i}"/>`;
    links += `<Relationship Id="rId${i}" Type="${relNs}/worksheet" Target="${pathName}"/>`;
    types += `<Override PartName="/xl/${pathName}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`;
    files[`xl/${pathName}`] = strToU8(`<worksheet xmlns="${mainNs}"><sheetData/></worksheet>`);
  }
  files['xl/workbook.xml'] = strToU8(`<workbook xmlns="${mainNs}" xmlns:r="${relNs}"><sheets>${sheets}</sheets></workbook>`);
  files['xl/_rels/workbook.xml.rels'] = strToU8(`<Relationships xmlns="${pkgNs}">${links}</Relationships>`);
  files['[Content_Types].xml'] = strToU8(`<Types xmlns="${pkgNs}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${types}</Types>`);
  assert.throws(() => readXlsx(zipSync(files), '17-sheets'), /超过 16 张/);
});

test('ZIP entry count boundary accepts 512 entries and rejects 513 entries', () => {
  const baseParts = unzipSync(writeXlsx(fixture()));
  const baseCount = Object.keys(baseParts).length;
  const parts512 = { ...baseParts };
  for (let i = baseCount + 1; i <= 512; i++) parts512[`xl/custom/item-${i}.xml`] = strToU8('<x/>');
  assert.equal(Object.keys(parts512).length, 512);
  const ok = readXlsx(zipSync(parts512), 'zip-512');
  assert.equal(ok.data.sheetOrder.length, 2);

  const parts513 = { ...parts512, 'xl/custom/item-513.xml': strToU8('<x/>') };
  assert.equal(Object.keys(parts513).length, 513);
  assert.throws(() => readXlsx(zipSync(parts513), 'zip-513'), /超出安全限制/);
});

test('cancelling an in-flight import terminates its worker cleanly and allows immediate re-import', async () => {
  const workers = [];
  const router = createFileRouter([
    {
      extensions: ['.xlsx'],
      maxBytes: 8 * 1048576,
      async read(file, signal) {
        const bytes = await file.arrayBuffer();
        return runFileWorker(
          () => {
            const w = {
              terminated: false,
              onmessage: null,
              onerror: null,
              onmessageerror: null,
              postMessage(job) {
                w.job = job;
              },
              terminate() {
                w.terminated = true;
              },
            };
            workers.push(w);
            return w;
          },
          { action: 'read', bytes, name: 'reimport' },
          [bytes],
          signal
        );
      },
    },
  ]);

  const xlsxBytes = writeXlsx(fixture());
  const file = new File([xlsxBytes], 'reimport.xlsx');

  const firstCtrl = new AbortController();
  const firstRun = router.preview(file, firstCtrl.signal);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(workers.length, 1);
  firstCtrl.abort();
  await assert.rejects(firstRun, { name: 'AbortError' });
  assert.equal(workers[0].terminated, true);

  const secondCtrl = new AbortController();
  const secondRun = router.preview(file, secondCtrl.signal);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(workers.length, 2);
  const parsed = readXlsx(new Uint8Array(workers[1].job.bytes), workers[1].job.name);
  workers[1].onmessage({ data: { result: parsed } });

  const result = await secondRun;
  assert.equal(workers[1].terminated, true);
  assert.equal(result.formulas, 0);
  assert.equal(result.data.sheets['sheet-1'].cellData[0][1].v, 5);
});
