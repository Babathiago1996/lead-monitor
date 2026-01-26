// Table row component for leads table
// Displays lead with checkbox, details, and action buttons

function LeadRow({ lead, isSelected, onSelect, onDelete }) {
  /**
   * Format date to readable string
   */
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  /**
   * Truncate text to specified length
   */
  const truncate = (text, maxLength) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      {/* Checkbox */}
      <td className="table-cell">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={onSelect}
          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
      </td>

      {/* Title */}
      <td className="table-cell">
        <div className="max-w-md">
          <p className="font-medium text-gray-900 truncate" title={lead.title}>
            {truncate(lead.title, 60)}
          </p>
          {lead.description && (
            <p className="text-sm text-gray-500 truncate mt-1" title={lead.description}>
              {truncate(lead.description, 80)}
            </p>
          )}
        </div>
      </td>

      {/* Source */}
      <td className="table-cell">
        <div className="max-w-[200px]">
          <span className="text-sm text-gray-900 truncate block" title={lead.source}>
            {lead.source}
          </span>
        </div>
      </td>

      {/* Keyword */}
      <td className="table-cell">
        <span className="badge badge-info">
          {lead.keywordMatched}
        </span>
      </td>

      {/* Date */}
      <td className="table-cell">
        <span className="text-sm text-gray-600">
          {formatDate(lead.createdAt)}
        </span>
      </td>

      {/* Status */}
      <td className="table-cell">
        {lead.alertSent ? (
          <span className="badge badge-success">
            Alerted
          </span>
        ) : (
          <span className="badge badge-warning">
            Pending
          </span>
        )}
      </td>

      {/* Actions */}
      <td className="table-cell">
        <div className="flex items-center space-x-2">
          {/* View Button */}
          <a
            href={lead.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:text-indigo-800 transition-colors"
            title="View opportunity"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              />
            </svg>
          </a>

          {/* Delete Button */}
          <button
            onClick={onDelete}
            className="text-red-600 hover:text-red-800 transition-colors"
            title="Delete lead"
          >
            <svg
              className="w-5 h-5"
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
          </button>
        </div>
      </td>
    </tr>
  );
}

export default LeadRow;