import { useUi } from '../../state/UiContext.jsx';
import { endTime } from './searchStaff.js';
import SearchForm from './SearchForm.jsx';
import SearchResults from './SearchResults.jsx';

export default function SearchPage() {
  const { search, searched } = useUi();
  const end = endTime(search.start, search.hours);
  return (
    <>
      <SearchForm end={end} />
      {searched && <SearchResults end={end} />}
    </>
  );
}
