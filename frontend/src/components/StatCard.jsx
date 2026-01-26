// Statistic card component
// Displays a single metric with icon and color

function StatCard({ title, value, icon, color = 'blue' }) {
  // Color variants
  const colorClasses = {
    blue: 'from-blue-500 to-blue-600',
    green: 'from-green-500 to-green-600',
    purple: 'from-purple-500 to-purple-600',
    indigo: 'from-indigo-500 to-indigo-600',
    red: 'from-red-500 to-red-600',
    yellow: 'from-yellow-500 to-yellow-600'
  };

  const gradientClass = colorClasses[color] || colorClasses.blue;

  return (
    <div className="card card-hover animate-fade-in">
      <div className="flex items-center justify-between">
        {/* Content */}
        <div>
          <p className="text-sm font-medium text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value.toLocaleString()}</p>
        </div>

        {/* Icon */}
        <div className={`w-14 h-14 bg-gradient-to-r ${gradientClass} rounded-lg flex items-center justify-center text-2xl shadow-md`}>
          {icon}
        </div>
      </div>

      {/* Optional trend indicator - can be added later */}
      {/* <div className="mt-4 flex items-center text-sm">
        <svg className="w-4 h-4 text-green-500 mr-1" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
        </svg>
        <span className="text-green-600 font-medium">12%</span>
        <span className="text-gray-600 ml-2">from last week</span>
      </div> */}
    </div>
  );
}

export default StatCard;