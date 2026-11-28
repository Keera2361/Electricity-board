import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const STATUS_OPTIONS = [
  { key: "All", label: "All Requests", color: "#4f46e5", bgClass: "btn-outline-primary", activeClass: "btn-primary", borderHex: "#4338ca", bgHex: "rgba(79, 70, 229, 0.7)", hoverHex: "#3730a3" },
  { key: "Approved", label: "Approved", color: "#2563eb", bgClass: "btn-outline-info", activeClass: "btn-info text-white", borderHex: "#1d4ed8", bgHex: "rgba(37, 99, 235, 0.7)", hoverHex: "#1e40af" },
  { key: "Pending", label: "Pending", color: "#f59e0b", bgClass: "btn-outline-warning", activeClass: "btn-warning text-dark", borderHex: "#d97706", bgHex: "rgba(245, 158, 11, 0.7)", hoverHex: "#b45309" },
  { key: "Rejected", label: "Rejected", color: "#ef4444", bgClass: "btn-outline-danger", activeClass: "btn-danger", borderHex: "#dc2626", bgHex: "rgba(239, 68, 68, 0.7)", hoverHex: "#991b1b" },
  { key: "Connection Released", label: "Connection Released", color: "#10b981", bgClass: "btn-outline-success", activeClass: "btn-success", borderHex: "#059669", bgHex: "rgba(16, 185, 129, 0.7)", hoverHex: "#047857" },
];

function Stats() {
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [chartType, setChartType] = useState("bar"); // "bar" | "line"
  const [chartData, setChartData] = useState({ labels: [], total_requests: [] });
  const [statusCounts, setStatusCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStats(selectedStatus);
  }, [selectedStatus]);

  const fetchStats = async (status) => {
    setLoading(true);
    setError(null);
    try {
      const url = status && status !== "All"
        ? `/api/connectionrequestdata/?status=${encodeURIComponent(status)}`
        : `/api/connectionrequestdata/`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Server returned error status: ${response.status}`);
      }
      const data = await response.json();
      setChartData({
        labels: data.labels || [],
        total_requests: data.total_requests || [],
      });
      if (data.status_counts) {
        setStatusCounts(data.status_counts);
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
      setError(err.message || "Failed to load connection statistics");
    } finally {
      setLoading(false);
    }
  };

  // Status configuration helper
  const currentConfig = useMemo(() => {
    return (
      STATUS_OPTIONS.find((opt) => opt.key === selectedStatus) ||
      STATUS_OPTIONS[0]
    );
  }, [selectedStatus]);

  // Total summary calculations
  const totalInCurrentView = useMemo(() => {
    return (chartData.total_requests || []).reduce((acc, curr) => acc + curr, 0);
  }, [chartData.total_requests]);

  const peakMonth = useMemo(() => {
    if (!chartData.total_requests || chartData.total_requests.length === 0) return null;
    const maxVal = Math.max(...chartData.total_requests);
    const maxIndex = chartData.total_requests.indexOf(maxVal);
    return {
      month: chartData.labels[maxIndex] || "N/A",
      count: maxVal,
    };
  }, [chartData]);

  const averageMonthlyRequests = useMemo(() => {
    if (!chartData.total_requests || chartData.total_requests.length === 0) return 0;
    const avg = totalInCurrentView / chartData.total_requests.length;
    return Math.round(avg);
  }, [chartData, totalInCurrentView]);

  const totalOverallRecords = useMemo(() => {
    const counts = Object.values(statusCounts);
    if (counts.length === 0) return totalInCurrentView;
    return counts.reduce((a, b) => a + b, 0);
  }, [statusCounts, totalInCurrentView]);

  // Build Chart.js dataset
  const datasetConfig = useMemo(() => {
    const isSingleColor = selectedStatus !== "All";
    
    // Dynamic bar colors with subtle variation or uniform based on status
    const backgroundColors = chartData.labels.map((_, idx) => {
      if (isSingleColor) {
        return currentConfig.bgHex;
      }
      // Pleasant multi-gradient for 'All'
      const palette = [
        "rgba(79, 70, 229, 0.75)",
        "rgba(59, 130, 246, 0.75)",
        "rgba(14, 165, 233, 0.75)",
        "rgba(16, 185, 129, 0.75)",
        "rgba(245, 158, 11, 0.75)",
        "rgba(239, 68, 68, 0.75)",
        "rgba(168, 85, 247, 0.75)",
      ];
      return palette[idx % palette.length];
    });

    const borderColors = chartData.labels.map((_, idx) => {
      if (isSingleColor) {
        return currentConfig.borderHex;
      }
      const palette = [
        "#4338ca",
        "#1d4ed8",
        "#0284c7",
        "#059669",
        "#d97706",
        "#dc2626",
        "#7e22ce",
      ];
      return palette[idx % palette.length];
    });

    return {
      labels: chartData.labels,
      datasets: [
        {
          label: `${selectedStatus} Connection Requests`,
          data: chartData.total_requests,
          backgroundColor: chartType === "line" ? "rgba(79, 70, 229, 0.15)" : backgroundColors,
          borderColor: chartType === "line" ? currentConfig.color : borderColors,
          borderWidth: chartType === "line" ? 3 : 2,
          borderRadius: chartType === "bar" ? 8 : 0,
          borderSkipped: false,
          fill: chartType === "line",
          tension: 0.35,
          pointBackgroundColor: currentConfig.color,
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 8,
          barPercentage: 0.65,
          categoryPercentage: 0.8,
        },
      ],
    };
  }, [chartData, selectedStatus, chartType, currentConfig]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: {
          font: {
            family: "'Segoe UI', Roboto, sans-serif",
            size: 13,
            weight: "600",
          },
          usePointStyle: true,
          padding: 20,
        },
      },
      title: {
        display: true,
        text: `Monthly Connection Requests (${selectedStatus})`,
        font: {
          family: "'Segoe UI', Roboto, sans-serif",
          size: 16,
          weight: "bold",
        },
        padding: {
          top: 10,
          bottom: 20,
        },
        color: "#1f2937",
      },
      tooltip: {
        backgroundColor: "rgba(17, 24, 39, 0.95)",
        titleFont: { size: 14, weight: "bold" },
        bodyFont: { size: 13 },
        padding: 12,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          label: function (context) {
            const count = context.parsed.y || 0;
            const percentage = totalInCurrentView > 0 ? ((count / totalInCurrentView) * 100).toFixed(1) : 0;
            return ` Requests: ${count.toLocaleString()} (${percentage}% of filtered total)`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: {
            family: "'Segoe UI', Roboto, sans-serif",
            size: 12,
            weight: "500",
          },
          color: "#4b5563",
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(156, 163, 175, 0.2)",
          borderDash: [5, 5],
        },
        ticks: {
          font: {
            family: "'Segoe UI', Roboto, sans-serif",
            size: 12,
          },
          color: "#4b5563",
          precision: 0,
        },
        title: {
          display: true,
          text: "Number of Requests",
          font: {
            family: "'Segoe UI', Roboto, sans-serif",
            size: 13,
            weight: "600",
          },
          color: "#374151",
        },
      },
    },
    animation: {
      duration: 750,
      easing: "easeInOutQuart",
    },
  };

  return (
    <div className="container-fluid py-4 px-md-4 mb-5" style={{ backgroundColor: "#f8fafc", minHeight: "90vh" }}>
      {/* Top Header Card */}
      <div className="card shadow-sm border-0 mb-4 rounded-3">
        <div className="card-body p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <Link to="/" className="btn btn-outline-secondary btn-sm rounded-pill px-3 me-2">
                  &larr; Back to Applicants
                </Link>
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-3 py-2 rounded-pill">
                  Interactive Analytics
                </span>
              </div>
              <h2 className="fw-bold mb-1 text-dark">Monthly Connection Requests</h2>
              <p className="text-muted mb-0">
                Visualize connection request volume grouped by month and filtered by status.
              </p>
            </div>

            <div className="d-flex gap-2 align-items-center">
              <button
                className="btn btn-light border btn-sm px-3 py-2 shadow-sm rounded-pill"
                onClick={() => fetchStats(selectedStatus)}
                title="Refresh chart data"
                disabled={loading}
              >
                {loading ? (
                  <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
                ) : (
                  <span>&#x21bb; Refresh</span>
                )}
              </button>
              
              {/* Chart style toggle */}
              <div className="btn-group" role="group" aria-label="Chart Type">
                <button
                  type="button"
                  className={`btn btn-sm ${chartType === "bar" ? "btn-dark" : "btn-outline-secondary"}`}
                  onClick={() => setChartType("bar")}
                >
                  Bar Chart
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${chartType === "line" ? "btn-dark" : "btn-outline-secondary"}`}
                  onClick={() => setChartType("line")}
                >
                  Trend Line
                </button>
              </div>
            </div>
          </div>

          <hr className="my-3 opacity-25" />

          {/* Status Filter Pill Buttons */}
          <div>
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
              <span className="fw-semibold text-secondary small text-uppercase tracking-wider">
                Filter by Status:
              </span>
              <span className="small text-muted">
                Showing data for: <strong className="text-dark">{currentConfig.label}</strong>
              </span>
            </div>

            <div className="d-flex flex-wrap gap-2">
              {STATUS_OPTIONS.map((option) => {
                const isSelected = selectedStatus === option.key;
                const count = option.key === "All" ? totalOverallRecords : statusCounts[option.key];
                return (
                  <button
                    key={option.key}
                    type="button"
                    className={`btn btn-sm rounded-pill px-3 py-2 d-flex align-items-center gap-2 transition-all ${
                      isSelected ? option.activeClass : option.bgClass
                    }`}
                    onClick={() => setSelectedStatus(option.key)}
                    style={{
                      boxShadow: isSelected ? "0 4px 12px rgba(0,0,0,0.12)" : "none",
                      fontWeight: isSelected ? "600" : "500",
                    }}
                  >
                    <span>{option.label}</span>
                    {count !== undefined && (
                      <span
                        className={`badge rounded-pill ${
                          isSelected ? "bg-white text-dark" : "bg-secondary text-white"
                        }`}
                        style={{ fontSize: "0.75rem" }}
                      >
                        {count.toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card shadow-sm border-0 h-100 rounded-3" style={{ borderLeft: `5px solid ${currentConfig.color}` }}>
            <div className="card-body p-3">
              <span className="text-muted small text-uppercase fw-semibold">
                {selectedStatus === "All" ? "Total Requests" : `${selectedStatus} Total`}
              </span>
              <div className="d-flex align-items-baseline justify-content-between mt-2">
                <h3 className="fw-bold mb-0 text-dark">
                  {loading ? "..." : totalInCurrentView.toLocaleString()}
                </h3>
                {selectedStatus !== "All" && totalOverallRecords > 0 && (
                  <span className="badge bg-light text-secondary border">
                    {((totalInCurrentView / totalOverallRecords) * 100).toFixed(1)}% of all
                  </span>
                )}
              </div>
              <small className="text-muted mt-1 d-block">
                Across {chartData.labels.length} months recorded
              </small>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card shadow-sm border-0 h-100 rounded-3 border-start border-4 border-info">
            <div className="card-body p-3">
              <span className="text-muted small text-uppercase fw-semibold">Peak Month</span>
              <div className="mt-2">
                <h3 className="fw-bold mb-0 text-dark">
                  {loading ? "..." : peakMonth ? peakMonth.count.toLocaleString() : "0"}
                </h3>
                <small className="text-info fw-semibold">
                  {loading ? "" : peakMonth ? peakMonth.month : "N/A"}
                </small>
              </div>
              <small className="text-muted mt-1 d-block">Highest request volume</small>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card shadow-sm border-0 h-100 rounded-3 border-start border-4 border-success">
            <div className="card-body p-3">
              <span className="text-muted small text-uppercase fw-semibold">Monthly Average</span>
              <div className="mt-2">
                <h3 className="fw-bold mb-0 text-dark">
                  {loading ? "..." : averageMonthlyRequests.toLocaleString()}
                </h3>
              </div>
              <small className="text-muted mt-1 d-block">Requests per active month</small>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-lg-3">
          <div className="card shadow-sm border-0 h-100 rounded-3 border-start border-4 border-primary">
            <div className="card-body p-3">
              <span className="text-muted small text-uppercase fw-semibold">Active Filter</span>
              <div className="mt-2">
                <span
                  className="badge rounded-pill px-3 py-2"
                  style={{
                    backgroundColor: currentConfig.bgHex,
                    color: "#0f172a",
                    fontSize: "0.95rem",
                    border: `1px solid ${currentConfig.borderHex}`,
                  }}
                >
                  {currentConfig.label}
                </span>
              </div>
              <small className="text-muted mt-2 d-block">
                {selectedStatus === "All" ? "Showing all application records" : `Filtered specifically by ${selectedStatus}`}
              </small>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="alert alert-danger shadow-sm rounded-3 d-flex align-items-center justify-content-between mb-4">
          <div>
            <strong>Error loading data:</strong> {error}
          </div>
          <button className="btn btn-sm btn-outline-danger" onClick={() => fetchStats(selectedStatus)}>
            Try Again
          </button>
        </div>
      )}

      {/* Main Chart Card */}
      <div className="card shadow-sm border-0 mb-4 rounded-3">
        <div className="card-header bg-white border-0 pt-4 px-4 pb-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            <h5 className="fw-bold mb-0 text-dark">Connection Requests by Month</h5>
            <small className="text-muted">
              Monthly distribution of electricity board connection requests
            </small>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span className="badge bg-light text-dark border px-3 py-2 rounded-pill">
              Status: <strong className="text-primary">{selectedStatus}</strong>
            </span>
          </div>
        </div>

        <div className="card-body p-4">
          {loading ? (
            <div
              className="d-flex flex-column align-items-center justify-content-center"
              style={{ minHeight: "420px" }}
            >
              <div className="spinner-border text-primary" style={{ width: "3rem", height: "3rem" }} role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-3 text-muted fw-medium">Loading visualization data...</p>
            </div>
          ) : chartData.labels && chartData.labels.length > 0 ? (
            <div style={{ position: "relative", height: "420px", width: "100%" }}>
              {chartType === "bar" ? (
                <Bar data={datasetConfig} options={chartOptions} />
              ) : (
                <Line data={datasetConfig} options={chartOptions} />
              )}
            </div>
          ) : (
            <div
              className="d-flex flex-column align-items-center justify-content-center text-center p-5 text-muted"
              style={{ minHeight: "350px" }}
            >
              <div style={{ fontSize: "3rem" }}>📊</div>
              <h5 className="mt-3 fw-bold">No Records Found</h5>
              <p className="text-muted mb-3">
                No connection requests were found for the selected status: <strong>{selectedStatus}</strong>.
              </p>
              <button
                className="btn btn-outline-primary btn-sm rounded-pill px-3"
                onClick={() => setSelectedStatus("All")}
              >
                Reset Filter to All
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Breakdown Table */}
      {!loading && chartData.labels && chartData.labels.length > 0 && (
        <div className="card shadow-sm border-0 rounded-3">
          <div className="card-header bg-white border-0 pt-4 px-4 pb-2">
            <h5 className="fw-bold mb-0 text-dark">Monthly Breakdown Summary</h5>
            <small className="text-muted">Exact metrics and proportion for each recorded month</small>
          </div>
          <div className="card-body px-4 pb-4">
            <div className="table-responsive">
              <table className="table table-hover table-bordered align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Month & Year</th>
                    <th className="text-end">Connection Requests</th>
                    <th className="text-end">Share of {selectedStatus === "All" ? "Total" : selectedStatus}</th>
                    <th style={{ minWidth: "160px" }}>Distribution Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.labels.map((label, idx) => {
                    const count = chartData.total_requests[idx] || 0;
                    const percentage = totalInCurrentView > 0 ? ((count / totalInCurrentView) * 100).toFixed(1) : 0;
                    const isPeak = peakMonth && peakMonth.month === label;

                    return (
                      <tr key={label} className={isPeak ? "table-light fw-semibold" : ""}>
                        <td>{idx + 1}</td>
                        <td>
                          {label}
                          {isPeak && (
                            <span className="badge bg-warning text-dark ms-2" style={{ fontSize: "0.7rem" }}>
                              Peak
                            </span>
                          )}
                        </td>
                        <td className="text-end fw-bold text-dark">{count.toLocaleString()}</td>
                        <td className="text-end text-muted">{percentage}%</td>
                        <td>
                          <div className="progress" style={{ height: "8px" }}>
                            <div
                              className="progress-bar"
                              role="progressbar"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: currentConfig.color,
                              }}
                              aria-valuenow={percentage}
                              aria-valuemin="0"
                              aria-valuemax="100"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="table-light fw-bold">
                  <tr>
                    <td colSpan="2">Total ({chartData.labels.length} Months)</td>
                    <td className="text-end text-primary">{totalInCurrentView.toLocaleString()}</td>
                    <td className="text-end">100%</td>
                    <td>-</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Stats;
