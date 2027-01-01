// Bundle the services and their shared reactive state as a single test instance.
export { searchService } from '../../src/services/search.service.ts';
export { searchController, searchState } from '../../src/search/store.ts';
export { bookmarksService } from '../../src/services/bookmarks.service.ts';
