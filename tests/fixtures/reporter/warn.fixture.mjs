import test from 'node:test';

test('synthetic advisory', t => {
  t.diagnostic('WARN CSS !important example.css: 2 > 1');
});
