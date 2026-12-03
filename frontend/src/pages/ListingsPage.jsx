import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import PropertyCard from '../components/PropertyCard.jsx';
import PropertyFilters, { EMPTY_FILTERS } from '../components/PropertyFilters.js';
import Pagination from '../components/Pagination.js';
import usePropertyListings from '../hooks/usePropertyListings.js';

const DEFAULT_ITEMS_PER_PAGE = 20;
const DEFAULT_SORT = { sortBy: 'ListingContractDate', sortOrder: 'DESC' };

function nonEmptyFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters)
      .map(([name, value]) => [name, typeof value === 'string' ? value.trim() : value])
      .filter(([, value]) => value !== ''),
  );
}

export default function ListingsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState({});
  const [sort, setSort] = useState(DEFAULT_SORT);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);
  const { listings, total, loading, error } = usePropertyListings(
    appliedFilters,
    sort,
    currentPage,
    itemsPerPage,
  );

  const refreshListings = useCallback((nextFilters) => {
    setCurrentPage(1);
    setSort(DEFAULT_SORT);
    setAppliedFilters(nonEmptyFilters(nextFilters));
  }, []);

  const changePage = useCallback((page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  }, []);

  const changeSort = useCallback((event) => {
    const { name, value } = event.target;
    setSort((currentSort) => ({ ...currentSort, [name]: value }));
    setCurrentPage(1);
  }, []);

  const totalPages = Math.ceil(total / itemsPerPage);
  // Convert the zero-based page offset to the one-based result numbers shown to users.
  const firstResult = total === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const lastResult = Math.min(currentPage * itemsPerPage, total);

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="brand" to="/" aria-label="IDX Exchange home">
          <span className="brand__symbol" aria-hidden="true">i</span>
          <span>IDX<span className="brand__light">exchange</span></span>
        </Link>
        <div className="header-note">
          <span className="status-dot" aria-hidden="true" />
          California properties
        </div>
      </header>

      <section className="listings">
        <div className="listings__intro">
          <p className="eyebrow">Find your place</p>
          <h1>Homes worth<br className="mobile-break" /> coming home to.</h1>
          <p className="listings__subtitle">
            Explore homes for sale and find a space that feels like yours.
          </p>
        </div>

        <PropertyFilters
          filters={filters}
          onChange={setFilters}
          onSearch={refreshListings}
          onClear={() => {
            setFilters(EMPTY_FILTERS);
            refreshListings(EMPTY_FILTERS);
          }}
        />

        <div className="listings__toolbar">
          <div>
            <h2>Featured listings</h2>
            <p className="listings__count" aria-live="polite">
              {loading
                ? 'Loading properties…'
                : `Showing ${firstResult.toLocaleString('en-US')}-${lastResult.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} properties`}
            </p>
          </div>
          <div className="listings__sort" aria-label="Sort properties">
            <label>
              <span>Sort by</span>
              <select name="sortBy" value={sort.sortBy} onChange={changeSort}>
                <option value="ListingContractDate">Date listed</option>
                <option value="L_SystemPrice">Price</option>
                <option value="LM_Int2_3">Square footage</option>
                <option value="L_Keyword2">Beds</option>
              </select>
            </label>
            <label>
              <span>Order</span>
              <select name="sortOrder" value={sort.sortOrder} onChange={changeSort}>
                <option value="ASC">
                  {sort.sortBy === 'ListingContractDate'
                    ? 'Oldest first'
                    : sort.sortBy === 'L_SystemPrice'
                      ? 'Price: low to high'
                      : 'Lowest first'}
                </option>
                <option value="DESC">
                  {sort.sortBy === 'ListingContractDate'
                    ? 'Newest first'
                    : sort.sortBy === 'L_SystemPrice'
                      ? 'Price: high to low'
                      : 'Highest first'}
                </option>
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="state-panel" role="status">
            <span className="spinner" aria-hidden="true" />
            <p>Finding homes for you…</p>
          </div>
        ) : error ? (
          <div className="state-panel state-panel--error" role="alert">
            <span className="state-panel__icon" aria-hidden="true">!</span>
            <h2>We couldn’t load the listings</h2>
            <p>{error}</p>
          </div>
        ) : listings.length === 0 ? (
          <div className="state-panel">
            <h2>No properties found</h2>
            <p>Try adjusting your filters or clear them to see all available properties.</p>
          </div>
        ) : (
          <>
            <div className="property-grid">
              {listings.map((property) => (
                <PropertyCard
                  key={`${property.L_ListingID || 'listing'}-${property.id}`}
                  property={property}
                />
              ))}
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={changePage}
            />
          </>
        )}
      </section>

      <footer className="site-footer">
        <span>IDX Exchange</span>
        <span>Homes for the next chapter.</span>
      </footer>
    </main>
  );
}
