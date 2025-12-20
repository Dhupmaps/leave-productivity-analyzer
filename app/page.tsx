'use client';
import { useState, useEffect } from 'react';
import { getSummaries } from './actions';

type SummaryItem = {
  id: number;
  month: string;
  totalExpected: number;
  totalActual: number;
  leavesTaken: number;
  productivity: number;
  employee: {
    id: number;
    name: string;
    email: string;
  };
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SummaryItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => { refreshData(); }, []);

  const refreshData = async () => {
    setLoadingData(true);
    try {
      console.log('[PAGE_DEBUG] Fetching summaries...');
      const summaries = await getSummaries();
      console.log('[PAGE_DEBUG] Received summaries:', summaries);
      console.log('[PAGE_DEBUG] Number of summaries:', summaries?.length || 0);
      if (summaries && Array.isArray(summaries)) {
        setData(summaries);
        console.log('[PAGE_DEBUG] Data set successfully');
      } else {
        console.warn('[PAGE_DEBUG] Summaries is not an array:', summaries);
        setData([]);
      }
    } catch (error) {
      console.error('[PAGE_ERROR] Failed to load summaries:', error);
      setData([]);
    } finally {
      setLoadingData(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (res.ok) {
        alert('Success! Data Analyzed.');
        refreshData();
      } else {
        const errorData = await res.json().catch(() => ({}));
        const errorMsg = errorData.details || errorData.error || 'Failed to process file.';
        alert(`Error: ${errorMsg}`);
        console.error('Upload error:', errorData);
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert(`Error: ${error instanceof Error ? error.message : 'Failed to process file.'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8 font-sans">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Leave & Productivity Analyzer</h1>
        
        {/* Upload Box */}
        <div className="bg-white p-6 rounded shadow mb-8">
          <form onSubmit={handleUpload} className="flex gap-4">
            <input 
              type="file" 
              accept=".xlsx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="border p-2 rounded w-full"
            />
            <button 
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-2 rounded font-bold hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Analyzing...' : 'Upload'}
            </button>
          </form>
        </div>

        {/* Results */}
        {loadingData ? (
          <div className="bg-white p-8 rounded shadow text-center">
            <p className="text-gray-500 text-lg">Loading data...</p>
          </div>
        ) : data.length === 0 ? (
          <div className="bg-white p-8 rounded shadow text-center">
            <p className="text-gray-500 text-lg">No attendance data available.</p>
            <p className="text-gray-400 text-sm mt-2">Upload an Excel file to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.map((item) => (
              <div key={item.id} className="bg-white p-6 rounded shadow border-l-4 border-blue-500">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">{item.employee.name}</h2>
                  <span className={`px-3 py-1 rounded text-sm font-bold ${
                    item.productivity >= 80 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {item.productivity.toFixed(1)}% Score
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Expected Hours</p>
                    <p className="font-semibold">{item.totalExpected}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Actual Hours</p>
                    <p className="font-semibold">{item.totalActual.toFixed(1)}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Leaves Taken</p>
                    <p className={`font-semibold ${item.leavesTaken > 2 ? 'text-red-600' : 'text-gray-800'}`}>
                      {item.leavesTaken} / 2
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}