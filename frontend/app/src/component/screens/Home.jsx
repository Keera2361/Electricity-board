import React from "react";
import { useState, useEffect } from "react";
import { Col, Row } from "react-bootstrap";
import { Link } from "react-router-dom";
import DatePicker from 'react-datepicker';

function Home() {
  const [data, setData] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [startDate , setStartDate] = useState(null);  
  const [endDate , setEndDate] = useState(null);
  const [searchQuery , setSearchQuery] = useState("");

  useEffect(() => {
    fetchData();
  }, [currentPage, startDate, endDate, searchQuery]);

  const formatDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    const month = `${d.getMonth() + 1}`.padStart(2, "0");
    const day = `${d.getDate()}`.padStart(2, "0");
    const year = d.getFullYear();
    return `${year}-${month}-${day}`;
  };

  const fetchData = async () => {
    try {
      let url = `/api/getApplicantsData/?page=${currentPage}`;
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;
      if (startDate) url += `&start_date=${formatDate(startDate)}`;
      if (endDate) url += `&end_date=${formatDate(endDate)}`;

      const response = await fetch(url);
      const jsonData = await response.json();
      setData(jsonData.connections || jsonData.data || []);
      setTotalPages(
        jsonData.total_pages ||
          (jsonData.data && jsonData.data.totalPages) ||
          1,
      );
    } catch (error) {
      console.log(error);
    }
  };

  const handleSearchChange = (event)=>{
    setSearchQuery(event.target.value);
    setCurrentPage(1);
  }
  const handleStartDateChange = (date)=>{
    setStartDate(date);
    setCurrentPage(1);
  }
  const handleEndDateChange = (date)=>{
    setEndDate(date);
    setCurrentPage(1);
  }

  return (
    <>
      <div className="container-fluid mt-4 mb-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h1 className="mb-0">Applicants Details</h1>
          <Link to="/StatisticsCollection" className="btn btn-primary d-inline-flex align-items-center gap-2">
            <span>📊</span> View Monthly Analytics &amp; Bar Chart
          </Link>
        </div>
        <hr />
        <Row className="align-items-center mb-3">
          <Col md={12}>
            <strong>Filter by Date of Application:</strong>
          </Col>
          <Col md={3} className="mt-2">
            <DatePicker
              selected={startDate}
              className="form-control"
              onChange={handleStartDateChange}
              placeholderText="From Date"
              dateFormat="yyyy-MM-dd"
            />
          </Col>
          <Col md={3} className="mt-2">
            <DatePicker
              selected={endDate}
              className="form-control"
              onChange={handleEndDateChange}
              placeholderText="End Date"
              dateFormat="yyyy-MM-dd"
            />
          </Col>
          <Col md={6} className="mt-2">
            <div className="input-group">
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, district, status, reviewer..."
                value={searchQuery}
                onChange={handleSearchChange}
              />
              {searchQuery && (
                <button
                  className="btn btn-outline-secondary"
                  type="button"
                  onClick={() => setSearchQuery("")}
                >
                  Clear
                </button>
              )}
            </div>
          </Col>
        </Row>
        <hr />
        <div className="table-responsive shadow-sm border rounded" style={{ maxHeight: "65vh", overflow: "auto" }}>
          <table className="table table-bordered table-striped table-hover mb-0 text-nowrap align-middle">
            <thead className="table-dark sticky-top">
              <tr>
                <th>ID</th>
                <th>Applicant Name</th>
                <th>Gender</th>
                <th>District</th>
                <th>State</th>
                <th>Pincode</th>
                <th>Ownership</th>
                <th>Govt ID Type</th>
                <th>ID Number</th>
                <th>Category</th>
                <th>Load Applied</th>
                <th>Date of Application</th>
                <th>Date of Approval</th>
                <th>Modified Date</th>
                <th>Status</th>
                <th>Reviewer ID</th>
                <th>Reviewer Name</th>
                <th>Reviewer Comments</th>
                <th className="text-center">Edit</th>
              </tr>
            </thead>
            <tbody>
              {data && data.length > 0 ? (
                data.map((item) => (
                  <tr key={item.id}>
                    <td>{item.id}</td>
                    <td>{item.Applicant?.Applicant_Name}</td>
                    <td>{item.Applicant?.Gender}</td>
                    <td>{item.Applicant?.District}</td>
                    <td>{item.Applicant?.State}</td>
                    <td>{item.Applicant?.Pincode}</td>
                    <td>{item.Applicant?.Ownership}</td>
                    <td>{item.Applicant?.GovtID_Type}</td>
                    <td>{item.Applicant?.ID_Number}</td>
                    <td>{item.Applicant?.Category}</td>
                    <td>{item.Load_Applied}</td>
                    <td>{item.Date_of_Application || "-"}</td>
                    <td>{item.Date_of_Approval || "-"}</td>
                    <td>{item.Modified_Date || "-"}</td>
                    <td>
                      <span className={`badge ${
                        item.Status === 'Connection Released' ? 'bg-success' :
                        item.Status === 'Approved' ? 'bg-primary' :
                        item.Status === 'Pending' ? 'bg-warning text-dark' :
                        item.Status === 'Rejected' ? 'bg-danger' : 'bg-secondary'
                      }`}>
                        {item.Status}
                      </span>
                    </td>
                    <td>{item.Reviewer_ID}</td>
                    <td>{item.Reviewer_Name}</td>
                    <td>{item.Reviewer_Comments}</td>
                    <td className="text-center">
                      <Link
                        to={`/editApplicant/${item.id}`}
                        className="btn btn-outline-success btn-sm"
                      >
                        View & Edit
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="19" className="text-center py-4 text-muted">
                    No applicant records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mt-3 gap-2">
          <div className="text-muted">
            Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
          </div>
          <nav aria-label="Page navigation">
            <ul className="pagination mb-0 flex-wrap">
              <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                <button
                  className="page-link"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                >
                  &laquo; Go to First
                </button>
              </li>
              <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                <button
                  className="page-link"
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
              </li>

              {Array.from({ length: totalPages }).map((_, index) => (
                <li
                  key={index}
                  className={`page-item ${currentPage === index + 1 ? "active" : ""}`}
                >
                  <button
                    className="page-link"
                    onClick={() => setCurrentPage(index + 1)}
                  >
                    {index + 1}
                  </button>
                </li>
              ))}

              <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                <button
                  className="page-link"
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </li>
              <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                <button
                  className="page-link"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                >
                  Last &raquo;
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </>
  );
}

export default Home;
