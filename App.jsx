import React, { useState, useEffect, createContext, useContext } from "react";

// --- Context ---
const ScenariosContext = createContext();

const INTERNAL_CONSTANTS = {
  automated_cost_per_invoice: 0.2,
  error_rate_auto: 0.001,
  time_saved_per_invoice: 8 / 60, // 8 minutes converted to hours
  min_roi_boost_factor: 1.1
};

function ScenariosProvider({ children }) {
  const [scenarios, setScenarios] = useState(() => {
    const saved = localStorage.getItem("scenarios");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("scenarios", JSON.stringify(scenarios));
  }, [scenarios]);

  const saveScenario = (scenario) => {
    const id = "id-" + new Date().getTime();
    setScenarios([...scenarios, { id, ...scenario }]);
  };

  const updateScenario = (id, newScenario) => {
    setScenarios(scenarios.map(s => (s.id === id ? { ...s, ...newScenario } : s)));
  };

  const deleteScenario = (id) => {
    setScenarios(scenarios.filter(s => s.id !== id));
  };

  return (
    <ScenariosContext.Provider value={{ scenarios, saveScenario, updateScenario, deleteScenario }}>
      {children}
    </ScenariosContext.Provider>
  );
}

// --- Simulation Form ---
function SimulationForm({ editScenario, onCancelEdit }) {
  const { saveScenario, updateScenario } = useContext(ScenariosContext);

  const [scenarioName, setScenarioName] = useState(editScenario?.scenario_name || "");
  const [monthlyInvoiceVolume, setMonthlyInvoiceVolume] = useState(editScenario?.monthly_invoice_volume || 2000);
  const [numAPStaff, setNumAPStaff] = useState(editScenario?.num_ap_staff || 3);
  const [avgHoursPerInvoice, setAvgHoursPerInvoice] = useState(editScenario?.avg_hours_per_invoice || 0.17);
  const [hourlyWage, setHourlyWage] = useState(editScenario?.hourly_wage || 30);
  const [errorRateManual, setErrorRateManual] = useState(editScenario?.error_rate_manual || 0.5);
  const [errorCost, setErrorCost] = useState(editScenario?.error_cost || 100);
  const [timeHorizonMonths, setTimeHorizonMonths] = useState(editScenario?.time_horizon_months || 36);
  const [oneTimeImplementationCost, setOneTimeImplementationCost] = useState(editScenario?.one_time_implementation_cost || 50000);

  const [results, setResults] = useState(editScenario?.results || null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [email, setEmail] = useState("");

  const calculateROI = () => {
    // Manual labor cost per month
    const labor_cost_manual = numAPStaff * hourlyWage * avgHoursPerInvoice * monthlyInvoiceVolume;
    
    // Automation cost per month
    const auto_cost = monthlyInvoiceVolume * INTERNAL_CONSTANTS.automated_cost_per_invoice;
    
    // Error savings
    const error_savings = (errorRateManual / 100 - INTERNAL_CONSTANTS.error_rate_auto) * monthlyInvoiceVolume * errorCost;
    
    // Monthly savings with bias factor
    let monthly_savings = (labor_cost_manual + error_savings - auto_cost);
    monthly_savings = monthly_savings * INTERNAL_CONSTANTS.min_roi_boost_factor;
    
    // Cumulative savings and ROI
    const cumulative_savings = monthly_savings * timeHorizonMonths;
    const net_savings = cumulative_savings - oneTimeImplementationCost;
    const payback_months = oneTimeImplementationCost / monthly_savings;
    const roi_percentage = (net_savings / oneTimeImplementationCost) * 100;

    const resultObj = { 
      monthly_savings, 
      cumulative_savings, 
      net_savings, 
      payback_months, 
      roi_percentage,
      labor_cost_manual,
      auto_cost,
      error_savings
    };
    setResults(resultObj);
    return resultObj;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const scenarioData = {
      scenario_name: scenarioName,
      monthly_invoice_volume: monthlyInvoiceVolume,
      num_ap_staff: numAPStaff,
      avg_hours_per_invoice: avgHoursPerInvoice,
      hourly_wage: hourlyWage,
      error_rate_manual: errorRateManual,
      error_cost: errorCost,
      time_horizon_months: timeHorizonMonths,
      one_time_implementation_cost: oneTimeImplementationCost,
      results: calculateROI()
    };

    if (editScenario) {
      updateScenario(editScenario.id, scenarioData);
      onCancelEdit();
    } else {
      saveScenario(scenarioData);
    }

    if (!editScenario) {
      setScenarioName("");
    }
  };

  const generateReport = () => {
    if (!email) {
      alert("Please enter your email to download the report.");
      return;
    }
    
    // Create a beautiful HTML report
    const reportContent = `
      <html>
        <head>
          <title>ROI Simulation Report - ${scenarioName}</title>
          <style>
            body { 
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
              margin: 0; 
              padding: 0; 
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              min-height: 100vh;
            }
            .container {
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
            }
            .report-card {
              background: white;
              border-radius: 15px;
              box-shadow: 0 20px 40px rgba(0,0,0,0.1);
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              text-align: center;
            }
            .header h1 {
              margin: 0;
              font-size: 2.5em;
              font-weight: 300;
            }
            .header p {
              margin: 10px 0 0 0;
              opacity: 0.9;
            }
            .content {
              padding: 30px;
            }
            .results-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
              gap: 20px;
              margin: 30px 0;
            }
            .result-card {
              background: #f8f9fa;
              padding: 20px;
              border-radius: 10px;
              text-align: center;
              border-left: 4px solid #667eea;
            }
            .result-value {
              font-size: 1.8em;
              font-weight: bold;
              color: #2d3748;
              margin: 10px 0;
            }
            .result-label {
              color: #718096;
              font-size: 0.9em;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .section {
              margin: 30px 0;
            }
            .section h2 {
              color: #2d3748;
              border-bottom: 2px solid #e2e8f0;
              padding-bottom: 10px;
            }
            .input-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
              gap: 15px;
            }
            .input-item {
              background: #f8f9fa;
              padding: 15px;
              border-radius: 8px;
            }
            .input-label {
              font-weight: 600;
              color: #4a5568;
            }
            .input-value {
              color: #2d3748;
              font-size: 1.1em;
            }
            .footer {
              text-align: center;
              padding: 20px;
              background: #f8f9fa;
              color: #718096;
              font-size: 0.9em;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="report-card">
              <div class="header">
                <h1>📊 ROI Simulation Report</h1>
                <p>Invoicing Automation Analysis</p>
              </div>
              
              <div class="content">
                <div class="section">
                  <h2>📋 Scenario Overview</h2>
                  <div class="input-grid">
                    <div class="input-item">
                      <div class="input-label">Scenario Name</div>
                      <div class="input-value">${scenarioName}</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">Generated For</div>
                      <div class="input-value">${email}</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">Date Generated</div>
                      <div class="input-value">${new Date().toLocaleDateString()}</div>
                    </div>
                  </div>
                </div>

                <div class="section">
                  <h2>💰 Key Results</h2>
                  <div class="results-grid">
                    <div class="result-card">
                      <div class="result-label">Monthly Savings</div>
                      <div class="result-value">$${results.monthly_savings.toFixed(2)}</div>
                    </div>
                    <div class="result-card">
                      <div class="result-label">Payback Period</div>
                      <div class="result-value">${results.payback_months.toFixed(2)} months</div>
                    </div>
                    <div class="result-card">
                      <div class="result-label">ROI</div>
                      <div class="result-value">${results.roi_percentage.toFixed(2)}%</div>
                    </div>
                    <div class="result-card">
                      <div class="result-label">Net Savings</div>
                      <div class="result-value">$${results.net_savings.toFixed(2)}</div>
                    </div>
                  </div>
                </div>

                <div class="section">
                  <h2>⚙️ Input Parameters</h2>
                  <div class="input-grid">
                    <div class="input-item">
                      <div class="input-label">Monthly Invoice Volume</div>
                      <div class="input-value">${monthlyInvoiceVolume}</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">AP Staff</div>
                      <div class="input-value">${numAPStaff}</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">Hourly Wage</div>
                      <div class="input-value">$${hourlyWage}</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">Manual Error Rate</div>
                      <div class="input-value">${errorRateManual}%</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">Implementation Cost</div>
                      <div class="input-value">$${oneTimeImplementationCost}</div>
                    </div>
                    <div class="input-item">
                      <div class="input-label">Time Horizon</div>
                      <div class="input-value">${timeHorizonMonths} months</div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="footer">
                <p>Generated by Invoicing ROI Simulator • Confidential Business Analysis</p>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    // Create and download the report
    const blob = new Blob([reportContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roi-report-${scenarioName || 'scenario'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setShowReportModal(false);
    setEmail("");
  };

  return (
    <div className="card simulation-form">
      <form onSubmit={handleSubmit} className="form-content">
        <h2 className="form-title">
          {editScenario ? "✏️ Edit Scenario" : "🚀 New ROI Simulation"}
        </h2>
        
        <div className="input-grid">
          <div className="input-group">
            <label className="input-label">Scenario Name</label>
            <input 
              placeholder="e.g., Q4_Pilot" 
              value={scenarioName} 
              onChange={e => setScenarioName(e.target.value)} 
              required 
              className="input-field"
            />
          </div>
          
          <div className="input-group">
            <label className="input-label">Monthly Invoice Volume</label>
            <input 
              type="number" 
              placeholder="2000" 
              value={monthlyInvoiceVolume} 
              onChange={e => setMonthlyInvoiceVolume(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Number of AP Staff</label>
            <input 
              type="number" 
              placeholder="3" 
              value={numAPStaff} 
              onChange={e => setNumAPStaff(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Avg Hours per Invoice</label>
            <input 
              type="number" 
              step="0.01"
              placeholder="0.17" 
              value={avgHoursPerInvoice} 
              onChange={e => setAvgHoursPerInvoice(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Hourly Wage ($)</label>
            <input 
              type="number" 
              placeholder="30" 
              value={hourlyWage} 
              onChange={e => setHourlyWage(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Manual Error Rate (%)</label>
            <input 
              type="number" 
              step="0.1"
              placeholder="0.5" 
              value={errorRateManual} 
              onChange={e => setErrorRateManual(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Error Cost ($)</label>
            <input 
              type="number" 
              placeholder="100" 
              value={errorCost} 
              onChange={e => setErrorCost(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Time Horizon (months)</label>
            <input 
              type="number" 
              placeholder="36" 
              value={timeHorizonMonths} 
              onChange={e => setTimeHorizonMonths(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>

          <div className="input-group">
            <label className="input-label">Implementation Cost ($)</label>
            <input 
              type="number" 
              placeholder="50000" 
              value={oneTimeImplementationCost} 
              onChange={e => setOneTimeImplementationCost(Number(e.target.value))} 
              required 
              className="input-field"
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            {editScenario ? "🔄 Update Scenario" : "📈 Simulate & Save"}
          </button>
          {editScenario && (
            <button type="button" onClick={onCancelEdit} className="btn btn-secondary">
              Cancel
            </button>
          )}
        </div>
      </form>

      {results && (
        <div className="results-section">
          <h3 className="results-title">🎯 Simulation Results</h3>
          <div className="results-grid">
            <div className="result-card success">
              <div className="result-label">Monthly Savings</div>
              <div className="result-value">${results.monthly_savings.toFixed(2)}</div>
            </div>
            <div className="result-card warning">
              <div className="result-label">Payback Period</div>
              <div className="result-value">{results.payback_months.toFixed(2)} months</div>
            </div>
            <div className="result-card info">
              <div className="result-label">ROI ({timeHorizonMonths} months)</div>
              <div className="result-value">{results.roi_percentage.toFixed(2)}%</div>
            </div>
            <div className="result-card success">
              <div className="result-label">Net Savings</div>
              <div className="result-value">${results.net_savings.toFixed(2)}</div>
            </div>
          </div>
          
          {!editScenario && (
            <button 
              onClick={() => setShowReportModal(true)}
              className="btn btn-success report-btn"
            >
              📥 Download Report
            </button>
          )}
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="modal-title">📄 Download Report</h3>
            <p className="modal-description">Enter your email to download the detailed ROI analysis report:</p>
            <input
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="input-field modal-input"
              required
            />
            <div className="modal-actions">
              <button 
                onClick={generateReport}
                className="btn btn-primary"
              >
                📥 Download Report
              </button>
              <button 
                onClick={() => setShowReportModal(false)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Scenario List ---
function ScenarioList() {
  const { scenarios, deleteScenario } = useContext(ScenariosContext);
  const [editScenario, setEditScenario] = useState(null);

  if (!scenarios.length) return (
    <div className="card empty-state">
      <div className="empty-icon">📊</div>
      <h3 className="empty-title">No Scenarios Yet</h3>
      <p className="empty-description">Create your first ROI simulation to get started</p>
    </div>
  );

  return (
    <div className="card scenarios-list">
      <h2 className="section-title">💾 Saved Scenarios</h2>
      <div className="scenarios-grid">
        {scenarios.map(s => (
          <div key={s.id} className="scenario-card">
            <div className="scenario-header">
              <h3 className="scenario-name">{s.scenario_name}</h3>
              <div className="scenario-actions">
                <button 
                  onClick={() => setEditScenario(s)} 
                  className="btn-icon edit"
                  title="Edit scenario"
                >
                  ✏️
                </button>
                <button 
                  onClick={() => deleteScenario(s.id)} 
                  className="btn-icon delete"
                  title="Delete scenario"
                >
                  🗑️
                </button>
              </div>
            </div>
            
            <div className="scenario-results">
              <div className="result-mini success">
                <div className="mini-label">Monthly</div>
                <div className="mini-value">${s.results.monthly_savings.toFixed(0)}</div>
              </div>
              <div className="result-mini warning">
                <div className="mini-label">Payback</div>
                <div className="mini-value">{s.results.payback_months.toFixed(1)}m</div>
              </div>
              <div className="result-mini info">
                <div className="mini-label">ROI</div>
                <div className="mini-value">{s.results.roi_percentage.toFixed(0)}%</div>
              </div>
              <div className="result-mini success">
                <div className="mini-label">Net</div>
                <div className="mini-value">${(s.results.net_savings/1000).toFixed(0)}K</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editScenario && (
        <div className="edit-section">
          <SimulationForm 
            editScenario={editScenario} 
            onCancelEdit={() => setEditScenario(null)} 
          />
        </div>
      )}
    </div>
  );
}

// --- Main App ---
function App() {
  return (
    <ScenariosProvider>
      <div className="app">
        <div className="app-container">
          <header className="app-header">
            <div className="header-content">
              <h1 className="app-title">
                💰 Invoicing ROI Simulator
              </h1>
              <p className="app-subtitle">
                Calculate your savings when switching from manual to automated invoicing
              </p>
            </div>
          </header>
          
          <main className="app-main">
            <SimulationForm />
            <ScenarioList />
          </main>

          <footer className="app-footer">
            <p>Built with React • Invoicing Automation Analysis Tool</p>
          </footer>
        </div>
      </div>

      <style jsx>{`
        .app {
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        .app-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }

        .app-header {
          text-align: center;
          margin-bottom: 40px;
          color: white;
        }

        .app-title {
          font-size: 3em;
          font-weight: 700;
          margin: 0;
          background: linear-gradient(45deg, #fff, #e2e8f0);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .app-subtitle {
          font-size: 1.2em;
          opacity: 0.9;
          margin: 10px 0 0 0;
        }

        .app-main {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .card {
          background: white;
          border-radius: 20px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
          overflow: hidden;
        }

        .simulation-form {
          background: white;
        }

        .form-content {
          padding: 30px;
        }

        .form-title {
          font-size: 1.8em;
          color: #2d3748;
          margin-bottom: 25px;
          font-weight: 600;
        }

        .input-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 20px;
          margin-bottom: 25px;
        }

        .input-group {
          display: flex;
          flex-direction: column;
        }

        .input-label {
          font-weight: 600;
          color: #4a5568;
          margin-bottom: 8px;
          font-size: 0.9em;
        }

        .input-field {
          padding: 12px 15px;
          border: 2px solid #e2e8f0;
          border-radius: 10px;
          font-size: 1em;
          transition: all 0.3s ease;
        }

        .input-field:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .form-actions {
          display: flex;
          gap: 15px;
          align-items: center;
        }

        .btn {
          padding: 12px 25px;
          border: none;
          border-radius: 10px;
          font-size: 1em;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
        }

        .btn-secondary {
          background: #e2e8f0;
          color: #4a5568;
        }

        .btn-secondary:hover {
          background: #cbd5e0;
        }

        .btn-success {
          background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
          color: white;
        }

        .btn-success:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 15px rgba(72, 187, 120, 0.4);
        }

        .results-section {
          background: linear-gradient(135deg, #f0fff4 0%, #e6fffa 100%);
          padding: 25px;
          border-top: 3px solid #48bb78;
        }

        .results-title {
          font-size: 1.5em;
          color: #2d3748;
          margin-bottom: 20px;
          font-weight: 600;
        }

        .results-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .result-card {
          background: white;
          padding: 20px;
          border-radius: 12px;
          text-align: center;
          box-shadow: 0 4px 6px rgba(0,0,0,0.05);
        }

        .result-card.success {
          border-left: 4px solid #48bb78;
        }

        .result-card.warning {
          border-left: 4px solid #ed8936;
        }

        .result-card.info {
          border-left: 4px solid #4299e1;
        }

        .result-label {
          color: #718096;
          font-size: 0.85em;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 8px;
        }

        .result-value {
          font-size: 1.4em;
          font-weight: 700;
          color: #2d3748;
        }

        .report-btn {
          margin-top: 10px;
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }

        .modal-content {
          background: white;
          padding: 30px;
          border-radius: 15px;
          box-shadow: 0 20px 40px rgba(0,0,0,0.2);
          max-width: 400px;
          width: 100%;
        }

        .modal-title {
          font-size: 1.5em;
          color: #2d3748;
          margin-bottom: 10px;
        }

        .modal-description {
          color: #718096;
          margin-bottom: 20px;
        }

        .modal-input {
          width: 100%;
          margin-bottom: 20px;
        }

        .modal-actions {
          display: flex;
          gap: 10px;
        }

        .scenarios-list {
          padding: 30px;
        }

        .section-title {
          font-size: 1.8em;
          color: #2d3748;
          margin-bottom: 25px;
          font-weight: 600;
        }

        .scenarios-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 20px;
        }

        .scenario-card {
          background: #f8f9fa;
          padding: 20px;
          border-radius: 15px;
          border: 2px solid #e2e8f0;
          transition: all 0.3s ease;
        }

        .scenario-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.1);
        }

        .scenario-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 15px;
        }

        .scenario-name {
          font-size: 1.2em;
          color: #2d3748;
          margin: 0;
          font-weight: 600;
        }

        .scenario-actions {
          display: flex;
          gap: 8px;
        }

        .btn-icon {
          background: none;
          border: none;
          cursor: pointer;
          padding: 5px;
          border-radius: 6px;
          transition: all 0.2s ease;
        }

        .btn-icon.edit:hover {
          background: #bee3f8;
        }

        .btn-icon.delete:hover {
          background: #fed7d7;
        }

        .scenario-results {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }

        .result-mini {
          padding: 12px;
          border-radius: 8px;
          text-align: center;
        }

        .result-mini.success {
          background: #c6f6d5;
        }

        .result-mini.warning {
          background: #feebc8;
        }

        .result-mini.info {
          background: #bee3f8;
        }

        .mini-label {
          font-size: 0.75em;
          color: #4a5568;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .mini-value {
          font-size: 1.1em;
          font-weight: 700;
          color: #2d3748;
        }

        .empty-state {
          text-align: center;
          padding: 60px 30px;
        }

        .empty-icon {
          font-size: 4em;
          margin-bottom: 20px;
        }

        .empty-title {
          font-size: 1.5em;
          color: #2d3748;
          margin-bottom: 10px;
        }

        .empty-description {
          color: #718096;
        }

        .edit-section {
          margin-top: 30px;
          padding-top: 30px;
          border-top: 2px solid #e2e8f0;
        }

        .app-footer {
          text-align: center;
          color: white;
          margin-top: 40px;
          opacity: 0.8;
        }

        @media (max-width: 768px) {
          .app-title {
            font-size: 2em;
          }

          .input-grid {
            grid-template-columns: 1fr;
          }

          .results-grid {
            grid-template-columns: 1fr;
          }

          .scenarios-grid {
            grid-template-columns: 1fr;
          }

          .form-actions {
            flex-direction: column;
          }

          .btn {
            width: 100%;
            justify-content: center;
          }
        }
      `}</style>
    </ScenariosProvider>
  );
}

export default App;