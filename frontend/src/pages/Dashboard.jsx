// Main dashboard page
// Shows statistics, recent leads, and quick actions
// Clean layout with cards and charts

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStats, getRecentLeads } from '../services/api';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import LeadCard from '../components/LeadCard';

function Dashboard({ onLogout }) {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentLeads, setRecentLeads] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  /**
   * Fetch dashboard statistics and recent leads
   */
  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError('');

    try {
      const [statsResponse, leadsResponse] = await Promise.all([
        getStats(),
        getRecentLeads(5)
      ]);

      if (statsResponse.data && statsResponse.data.success) {
        setStats(statsResponse.data.stats);
      }

      if (leadsResponse.data && leadsResponse.data.success) {
        setRecentLeads(leadsResponse.data.leads);
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-container">
      <Navbar onLogout={onLogout} />

      <div className="content-wrapper">
        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Overview of your job alert system performance
          </p>
        </div>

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
                  onClick={fetchDashboardData}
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
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        ) : (
          <>
            {/* Statistics Grid */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                  title="Total Leads"
                  value={stats.total}
                  icon="📊"
                  color="blue"
                />
                <StatCard
                  title="Today"
                  value={stats.today}
                  icon="📅"
                  color="green"
                />
                <StatCard
                  title="This Week"
                  value={stats.week}
                  icon="📈"
                  color="purple"
                />
                <StatCard
                  title="This Month"
                  value={stats.month}
                  icon="🎯"
                  color="indigo"
                />
              </div>
            )}

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Top Sources */}
              {stats && stats.bySource && stats.bySource.length > 0 && (
                <div className="card">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Top Sources
                  </h2>
                  <div className="space-y-3">
                    {stats.bySource.slice(0, 5).map((source, index) => (
                      <div
                        key={source._id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center">
                          <span className="text-lg font-bold text-gray-400 mr-3 w-6">
                            {index + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-900">
                            {source._id}
                          </span>
                        </div>
                        <span className="badge badge-info">
                          {source.count} leads
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Top Keywords */}
              {stats && stats.byKeyword && stats.byKeyword.length > 0 && (
                <div className="card">
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Top Keywords
                  </h2>
                  <div className="space-y-3">
                    {stats.byKeyword.slice(0, 5).map((keyword, index) => (
                      <div
                        key={keyword._id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center">
                          <span className="text-lg font-bold text-gray-400 mr-3 w-6">
                            {index + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-900">
                            {keyword._id}
                          </span>
                        </div>
                        <span className="badge badge-success">
                          {keyword.count} matches
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Recent Leads */}
            <div className="card">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">
                  Recent Opportunities
                </h2>
                <button
                  onClick={() => navigate('/leads')}
                  className="btn btn-ghost text-indigo-600 hover:text-indigo-700"
                >
                  View All →
                </button>
              </div>

              {recentLeads.length === 0 ? (
                <div className="text-center py-12">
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
                  <p className="text-gray-600 mb-2">No opportunities yet</p>
                  <p className="text-sm text-gray-500">
                    New opportunities will appear here automatically
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentLeads.map((lead) => (
                    <LeadCard key={lead._id} lead={lead} />
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => navigate('/leads')}
                className="btn btn-primary flex items-center justify-center"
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
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                Browse All Leads
              </button>

              <button
                onClick={fetchDashboardData}
                className="btn btn-secondary flex items-center justify-center"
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
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Refresh Data
              </button>

              <button
                onClick={onLogout}
                className="btn btn-ghost flex items-center justify-center"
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
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
                Sign Out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Dashboard;