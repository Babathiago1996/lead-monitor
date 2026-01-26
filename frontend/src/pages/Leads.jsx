// Leads management page
// Full CRUD operations, filtering, search, pagination
// Professional data table with actions

import { useState, useEffect } from 'react';
import { getLeads, getSources, getKeywords, deleteLead, deleteLeads } from '../services/api';
import Navbar from '../components/Navbar';
import LeadRow from '../components/LeadRow';
import Pagination from '../components/Pagination';
import FilterBar from '../components/FilterBar';

function Leads({ onLogout }) {
  const [leads, setLeads] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters
  const [sources, setSources] = useState([]);
  const [keywords, setKeywords] = useState([]);
  const [selectedSource, setSelectedSource] = useState('');
  const [selectedKeyword, setSelectedKeyword] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Selection
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    fetchFilterOptions();
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [currentPage, selectedSource, selectedKeyword, startDate, endDate]);

  /**
   * Fetch filter dropdown options
   */
  const fetchFilterOptions = async () => {
    try {
      const [sourcesRes, keywordsRes] = await Promise.all([
        getSources(),
        getKeywords()
      ]);

      if (sourcesRes.data && sourcesRes.data.success) {
        setSources(sourcesRes.data.sources);
      }

      if (keywordsRes.data && keywordsRes.data.success) {
        setKeywords(keywordsRes.data.keywords);
      }
    } catch (err) {
      console.error('Filter options fetch error:', err);
    }
  };

  /**
   * Fetch leads with current filters
   */
  const fetchLeads = async () => {
    setIsLoading(true);
    setError('');

    try {
      const params = {
        page: currentPage,
        limit: 20
      };

      if (selectedSource) params.source = selectedSource;
      if (selectedKeyword) params.keyword = selectedKeyword;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await getLeads(params);

      if (response.data && response.data.success) {
        setLeads(response.data.leads);
        setTotal(response.data.total);
        setPages(response.data.pages);
        setSelectedLeads([]);
        setSelectAll(false);
      }
    } catch (err) {
      console.error('Fetch leads error:', err);
      setError('Failed to load leads. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle page change
   */
  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  /**
   * Clear all filters
   */
  const clearFilters = () => {
    setSelectedSource('');
    setSelectedKeyword('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  /**
   * Toggle select all leads
   */
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(leads.map(lead => lead._id));
    }
    setSelectAll(!selectAll);
  };

  /**
   * Toggle individual lead selection
   */
  const handleSelectLead = (leadId) => {
    if (selectedLeads.includes(leadId)) {
      setSelectedLeads(selectedLeads.filter(id => id !== leadId));
      setSelectAll(false);
    } else {
      const newSelected = [...selectedLeads, leadId];
      setSelectedLeads(newSelected);
      if (newSelected.length === leads.length) {
        setSelectAll(true);
      }
    }
  };

  /**
   * Delete single lead
   */
  const handleDeleteLead = async (leadId) => {
    if (!confirm('Are you sure you want to delete this lead?')) {
      return;
    }

    try {
      await deleteLead(leadId);
      await fetchLeads();
    } catch (err) {
      console.error('Delete lead error:', err);
      alert('Failed to delete lead. Please try again.');
    }
  };

  /**
   * Delete selected leads
   */
  const handleDeleteSelected = async () => {
    if (selectedLeads.length === 0) {
      return;
    }

    if (!confirm(`Are you sure you want to delete ${selectedLeads.length} lead(s)?`)) {
      return;
    }

    try {
      await deleteLeads(selectedLeads);
      await fetchLeads();
    } catch (err) {
      console.error('Delete selected error:', err);
      alert('Failed to delete leads. Please try again.');
    }
  };

  return (
    <div className="page-container">
      <Navbar onLogout={onLogout} />

      <div className="content-wrapper">
        {/* Page Header */}
        <div className="page-header">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="page-title">All Leads</h1>
              <p className="page-subtitle">
                {total > 0 ? `${total} total opportunities found` : 'No opportunities yet'}
              </p>
            </div>
            
            {/* Bulk Actions */}
            {selectedLeads.length > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="btn btn-danger flex items-center animate-fade-in"
              >
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Delete {selectedLeads.length} Selected
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <FilterBar
          sources={sources}
          keywords={keywords}
          selectedSource={selectedSource}
          selectedKeyword={selectedKeyword}
          startDate={startDate}
          endDate={endDate}
          onSourceChange={setSelectedSource}
          onKeywordChange={setSelectedKeyword}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onClearFilters={clearFilters}
        />

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg animate-fade-in">
            <div className="flex items-start">
              <svg
                className="w-5 h-5 text-red-600 mt-0.5 mr-3 flex-shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="text-sm text-red-800">{error}</p>
                <button
                  onClick={fetchLeads}
                  className="mt-2 text-sm text-red-600 underline hover:text-red-700"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="spinner w-12 h-12 border-4 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading leads...</p>
          </div>
        ) : leads.length === 0 ? (
          /* Empty State */
          <div className="card text-center py-12">
            <svg
              className="w-16 h-16 text-gray-300 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="text-gray-600 mb-2">No leads found</p>
            <p className="text-sm text-gray-500 mb-4">
              {selectedSource || selectedKeyword || startDate || endDate
                ? 'Try adjusting your filters'
                : 'New opportunities will appear here automatically'}
            </p>
            {(selectedSource || selectedKeyword || startDate || endDate) && (
              <button onClick={clearFilters} className="btn btn-secondary">
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          /* Leads Table */
          <>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table">
                  <thead className="table-header">
                    <tr>
                      <th className="table-header-cell w-12">
                        <input
                          type="checkbox"
                          checked={selectAll}
                          onChange={handleSelectAll}
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                        />
                      </th>
                      <th className="table-header-cell">Title</th>
                      <th className="table-header-cell">Source</th>
                      <th className="table-header-cell">Keyword</th>
                      <th className="table-header-cell">Date</th>
                      <th className="table-header-cell">Status</th>
                      <th className="table-header-cell">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="table-body">
                    {leads.map((lead) => (
                      <LeadRow
                        key={lead._id}
                        lead={lead}
                        isSelected={selectedLeads.includes(lead._id)}
                        onSelect={() => handleSelectLead(lead._id)}
                        onDelete={() => handleDeleteLead(lead._id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {pages > 1 && (
              <Pagination
                currentPage={currentPage}
                totalPages={pages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Leads;