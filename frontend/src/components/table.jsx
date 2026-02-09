export default function Table({ headers, data, renderRow, emptyMessage = "Tidak ada data tersedia", showActions = true }) {
  return (
    <div className="overflow-x-auto sm:overflow-x-visible">
      <table className="min-w-full divide-y divide-gray-700">
        <thead className="bg-gray-700">
          <tr>
            {headers.map((header, index) => (
              <th
                key={index}
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider"
              >
                {header}
              </th>
            ))}
            {showActions && (
              <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                Aksi
              </th>
            )}
          </tr>
        </thead>
        <tbody className="bg-gray-800 divide-y divide-gray-700">
          {data && data.length > 0 ? (
            data.map((item, index) => (
              <tr key={item.id || index} className={index % 2 === 0 ? 'bg-gray-800' : 'bg-gray-900'}>
                {renderRow(item)}
                {showActions && (
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {item.actions}
                  </td>
                )}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={showActions ? headers.length + 1 : headers.length} className="px-6 py-4 text-center text-sm text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}