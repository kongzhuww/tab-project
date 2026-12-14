import { registerResourceProvider } from '../../sdk/resource-provider';
import { articleResourceProvider } from './article.provider';
import { promptResourceProvider } from './prompt.provider';
import { bookResourceProvider } from './book.provider';
import { officeResourceProvider } from './office.provider';
import { imageResourceProvider } from './image.provider';

let registered = false;

export function registerBuiltinResourceProviders(): void {
  if (registered) return;
  registered = true;
  registerResourceProvider(articleResourceProvider);
  registerResourceProvider(promptResourceProvider);
  registerResourceProvider(bookResourceProvider);
  registerResourceProvider(officeResourceProvider);
  registerResourceProvider(imageResourceProvider);
}

export {
  articleResourceProvider,
  promptResourceProvider,
  bookResourceProvider,
  officeResourceProvider,
  imageResourceProvider,
};
