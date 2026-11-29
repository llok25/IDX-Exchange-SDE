import { useEffect, useRef, useState } from 'react';
import { fetchProperties } from '../api/client.js';

export default function usePropertyListings(appliedFilters, sort, currentPage, itemsPerPage) {
  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const searchController = useRef(null);
  const searchRequestId = useRef(0);

  useEffect(() => {
    const requestId = searchRequestId.current + 1;
    searchRequestId.current = requestId;
    const controller = new AbortController();
    searchController.current?.abort();
    searchController.current = controller;
    setListings([]);
    setTotal(0);
    setLoading(true);
    setError('');

    fetchProperties(
      {
        ...appliedFilters,
        ...sort,
        limit: itemsPerPage,
        offset: (currentPage - 1) * itemsPerPage,
      },
      { signal: controller.signal },
    ).then((data) => {
      if (searchRequestId.current === requestId && !controller.signal.aborted) {
        setListings(data.results);
        setTotal(data.total);
      }
    }).catch((requestError) => {
      if (!controller.signal.aborted && searchRequestId.current === requestId) {
        setError(requestError.message || 'Listings could not be loaded.');
      }
    }).finally(() => {
      if (!controller.signal.aborted && searchRequestId.current === requestId) {
        setLoading(false);
        searchController.current = null;
      }
    });

    return () => {
      controller.abort();
      if (searchController.current === controller) {
        searchController.current = null;
      }
    };
  }, [appliedFilters, currentPage, itemsPerPage, sort]);

  return { listings, total, loading, error };
}
