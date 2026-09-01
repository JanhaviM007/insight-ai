import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ColumnInfo {
  name: string;
  dtype: string;
  missing: number;
  unique: number;
}

interface DatasetResult {
  filename: string;
  rows: number;
  columns: number;
  duplicate_rows: number;
  missing_cells: number;
  column_info: ColumnInfo[];
  completeness: number;
  duplicate_rate: number;
  quality_score: number;
  insights: string[];
  categorical_summary: Record<string, Record<string, number>>;
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<DatasetResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/datasets/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error("Upload failed.");
      }

      const data: DatasetResult = await response.json();
      setResult(data);
    } catch (err) {
      setError("Something went wrong while analyzing the dataset.");
    } finally {
      setLoading(false);
    }
  };
  const genderData = result?.categorical_summary?.["Gender"]
  ? Object.entries(result.categorical_summary["Gender"]).map(
      ([name, value]) => ({
        name,
        value,
      })
    )
  : [];

  return (
    <div className="app">
      <header>
        <h1>InsightAI</h1>
        <p>Upload a dataset and understand it instantly.</p>
      </header>

      <main>
        <section className="upload-section">
          <input
            type="file"
            accept=".csv,.xlsx"
            onChange={(event) => {
              const selectedFile = event.target.files?.[0];

              if (selectedFile) {
                setFile(selectedFile);
                setResult(null);
                setError("");
              }
            }}
          />

          {file && <p>Selected: {file.name}</p>}

          <button onClick={handleUpload} disabled={loading}>
            {loading ? "Analyzing..." : "Analyze Dataset"}
          </button>

          {error && <p>{error}</p>}
        </section>

        {result && (
          <>
            <section className="overview">
              <h2>Dataset Overview</h2>

              <p>
                <strong>File:</strong> {result.filename}
              </p>

              <div className="stats">
                <div>
                  <strong>{result.rows.toLocaleString()}</strong>
                  <span>Rows</span>
                </div>

                <div>
                  <strong>{result.columns}</strong>
                  <span>Columns</span>
                </div>

                <div>
                  <strong>{result.missing_cells.toLocaleString()}</strong>
                  <span>Missing Cells</span>
                </div>

                <div>
                  <strong>{result.duplicate_rows}</strong>
                  <span>Duplicate Rows</span>
                </div>
              </div>
              <div className="quality">
              <h3>Data Quality Score</h3>

              <strong>{result.quality_score}%</strong>

              <p>
                Dataset completeness: {result.completeness}%
              </p>

              <p>
                Duplicate rate: {result.duplicate_rate}%
              </p>
            </div>
            </section>

            <section className="columns-section">
              <h2>Column Analysis</h2>

              <table>
                <thead>
                  <tr>
                    <th>Column</th>
                    <th>Data Type</th>
                    <th>Missing</th>
                    <th>Unique</th>
                  </tr>
                </thead>

                <tbody>
                  {result.column_info.map((column) => (
                    <tr key={column.name}>
                      <td>{column.name}</td>
                      <td>{column.dtype}</td>
                      <td>{column.missing}</td>
                      <td>{column.unique}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="insights-section">
              <section className="charts-section">
              <h2>Visual Analytics</h2>

              <div className="chart-card">
                <h3>Gender Distribution</h3>

                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={genderData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <h2>Key Insights</h2>

            <div className="insights-list">
              {result.insights.map((insight, index) => (
                <div className="insight-card" key={index}>
                  <span className="insight-number">{index + 1}</span>
                  <p>{insight}</p>
                </div>
              ))}
            </div>
          </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;