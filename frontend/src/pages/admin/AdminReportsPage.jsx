import { useEffect, useState } from 'react';
import { FileSpreadsheet, FileDown } from 'lucide-react';
import api from '../../lib/api';

const REPORT_TYPES = [
  { id: 'sales', label: 'Sales & Orders Report' },
  { id: 'revenue', label: 'Revenue & Tax Report' },
  { id: 'products', label: 'Product-Wise Sales' },
  { id: 'categories', label: 'Category-Wise Sales' },
  { id: 'inventory', label: 'Inventory Valuation' },
  { id: 'customers', label: 'Customer Directory' },
  { id: 'payments', label: 'Payment Transactions' },
];

export default function AdminReportsPage() {
  const [type, setType] = useState('sales');
  const [columns, setColumns] = useState([]);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api.get(`/admin/reports?type=${type}&format=json`).then((res) => {
      setColumns(res.data.columns || []);
      setRows(res.data.rows || []);
    });
  }, [type]);

  const exportFile = async (format) => {
    const response = await api.get(`/admin/reports?type=${type}&format=${format}`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-report.${format}`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-gray-900">Reports & Export</h1>
        <div className="flex gap-2">
          <button onClick={() => exportFile('csv')} className="btn-outline !py-2 text-xs">
            <FileDown className="h-4 w-4 text-orange-600" /> Export CSV
          </button>
          <button onClick={() => exportFile('xlsx')} className="btn-primary !py-2 text-xs">
            <FileSpreadsheet className="h-4 w-4" /> Export Excel (.xlsx)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            onClick={() => setType(rt.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              type === rt.id ? 'bg-orange-600 text-white' : 'border border-gray-200 bg-white text-gray-700'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <div className="card overflow-x-auto p-4">
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">No records for this report yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-gray-500">
                {columns.map((c) => (
                  <th key={c} className="py-2 pr-4 font-bold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c} className="py-2.5 pr-4">{r[c]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
