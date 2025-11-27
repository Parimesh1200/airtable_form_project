import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Save, LogOut, Eye, Database } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export default function AirtableFormApp() {
  const [user, setUser] = useState(null);
  const [bases, setBases] = useState([]);
  const [tables, setTables] = useState([]);
  const [fields, setFields] = useState([]);
  const [selectedBase, setSelectedBase] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [formDefinition, setFormDefinition] = useState({
    name: '',
    baseId: '',
    tableId: '',
    questions: []
  });
  const [savedForms, setSavedForms] = useState([]);
  const [responses, setResponses] = useState([]);
  const [view, setView] = useState('builder');
  const [selectedForm, setSelectedForm] = useState(null);
  const [formResponse, setFormResponse] = useState({});
  useEffect(() => {
  // Handle OAuth callback
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');
  if (token) {
    localStorage.setItem('token', token);
    window.history.replaceState({}, '', '/');
    checkAuth();
  }
}, []);
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          loadBases();
          loadForms();
          loadResponses();
        }
      } catch (err) {
        console.error('Auth check failed:', err);
      }
    }
  };

  const loginWithAirtable = () => {
    window.location.href = `${API_URL}/auth/airtable`;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setBases([]);
    setTables([]);
    setFields([]);
  };

  const loadBases = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/airtable/bases`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setBases(data.bases || []);
    } catch (err) {
      console.error('Failed to load bases:', err);
    }
  };

  const loadTables = async (baseId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/airtable/tables/${baseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setTables(data.tables || []);
    } catch (err) {
      console.error('Failed to load tables:', err);
    }
  };

  const loadFields = async (baseId, tableId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/airtable/fields/${baseId}/${tableId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setFields(data.fields || []);
    } catch (err) {
      console.error('Failed to load fields:', err);
    }
  };

  const handleBaseChange = (baseId) => {
    setSelectedBase(baseId);
    setSelectedTable('');
    setFields([]);
    setFormDefinition({ ...formDefinition, baseId, tableId: '', questions: [] });
    loadTables(baseId);
  };

  const handleTableChange = (tableId) => {
    setSelectedTable(tableId);
    setFormDefinition({ ...formDefinition, tableId, questions: [] });
    loadFields(selectedBase, tableId);
  };

  const addQuestion = () => {
    setFormDefinition({
      ...formDefinition,
      questions: [
        ...formDefinition.questions,
        {
          id: Date.now().toString(),
          fieldId: '',
          fieldName: '',
          fieldType: '',
          label: '',
          required: false,
          conditionalLogic: {
            enabled: false,
            dependsOn: '',
            condition: 'equals',
            value: ''
          }
        }
      ]
    });
  };

  const updateQuestion = (id, updates) => {
    setFormDefinition({
      ...formDefinition,
      questions: formDefinition.questions.map(q =>
        q.id === id ? { ...q, ...updates } : q
      )
    });
  };

  const removeQuestion = (id) => {
    setFormDefinition({
      ...formDefinition,
      questions: formDefinition.questions.filter(q => q.id !== id)
    });
  };

  const saveForm = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/forms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formDefinition)
      });
      if (res.ok) {
        alert('Form saved successfully!');
        loadForms();
        setFormDefinition({ name: '', baseId: '', tableId: '', questions: [] });
      }
    } catch (err) {
      console.error('Failed to save form:', err);
    }
  };

  const loadForms = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/forms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setSavedForms(data.forms || []);
    } catch (err) {
      console.error('Failed to load forms:', err);
    }
  };

  const loadResponses = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/responses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setResponses(data.responses || []);
    } catch (err) {
      console.error('Failed to load responses:', err);
    }
  };

  const submitFormResponse = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_URL}/responses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          formId: selectedForm._id,
          answers: formResponse
        })
      });
      if (res.ok) {
        alert('Response submitted successfully!');
        setFormResponse({});
        setSelectedForm(null);
        loadResponses();
      }
    } catch (err) {
      console.error('Failed to submit response:', err);
    }
  };

  const shouldShowQuestion = (question) => {
    if (!question.conditionalLogic.enabled) return true;

    const dependsOnAnswer = formResponse[question.conditionalLogic.dependsOn];
    const targetValue = question.conditionalLogic.value;

    switch (question.conditionalLogic.condition) {
      case 'equals':
        return dependsOnAnswer === targetValue;
      case 'notEquals':
        return dependsOnAnswer !== targetValue;
      case 'contains':
        return dependsOnAnswer?.includes(targetValue);
      default:
        return true;
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
          <h1 className="text-3xl font-bold text-gray-800 mb-6">Airtable Form Builder</h1>
          <p className="text-gray-600 mb-8">Connect your Airtable account to create dynamic forms</p>
          <button
            onClick={loginWithAirtable}
            className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg hover:bg-indigo-700 transition"
          >
            Login with Airtable
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-indigo-600">Airtable Form Builder</h1>
          <div className="flex gap-4">
            <button
              onClick={() => setView('builder')}
              className={`px-4 py-2 rounded ${view === 'builder' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}
            >
              Form Builder
            </button>
            <button
              onClick={() => setView('fill')}
              className={`px-4 py-2 rounded ${view === 'fill' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}
            >
              <Eye className="inline w-4 h-4 mr-2" />
              Fill Forms
            </button>
            <button
              onClick={() => setView('responses')}
              className={`px-4 py-2 rounded ${view === 'responses' ? 'bg-indigo-600 text-white' : 'bg-gray-200'}`}
            >
              <Database className="inline w-4 h-4 mr-2" />
              Responses
            </button>
            <button
              onClick={logout}
              className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
            >
              <LogOut className="inline w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto p-6">
        {view === 'builder' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold mb-6">Create Form</h2>
            
            <input
              type="text"
              placeholder="Form Name"
              value={formDefinition.name}
              onChange={(e) => setFormDefinition({ ...formDefinition, name: e.target.value })}
              className="w-full p-3 border rounded mb-4"
            />

            <select
              value={selectedBase}
              onChange={(e) => handleBaseChange(e.target.value)}
              className="w-full p-3 border rounded mb-4"
            >
              <option value="">Select Airtable Base</option>
              {bases.map(base => (
                <option key={base.id} value={base.id}>{base.name}</option>
              ))}
            </select>

            {selectedBase && (
              <select
                value={selectedTable}
                onChange={(e) => handleTableChange(e.target.value)}
                className="w-full p-3 border rounded mb-4"
              >
                <option value="">Select Table</option>
                {tables.map(table => (
                  <option key={table.id} value={table.id}>{table.name}</option>
                ))}
              </select>
            )}

            {formDefinition.questions.map((question, idx) => (
              <div key={question.id} className="border rounded p-4 mb-4 bg-gray-50">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-bold">Question {idx + 1}</h3>
                  <button onClick={() => removeQuestion(question.id)} className="text-red-500">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                <select
                  value={question.fieldId}
                  onChange={(e) => {
                    const field = fields.find(f => f.id === e.target.value);
                    updateQuestion(question.id, {
                      fieldId: e.target.value,
                      fieldName: field?.name || '',
                      fieldType: field?.type || ''
                    });
                  }}
                  className="w-full p-2 border rounded mb-2"
                >
                  <option value="">Select Field</option>
                  {fields.map(field => (
                    <option key={field.id} value={field.id}>{field.name} ({field.type})</option>
                  ))}
                </select>

                <input
                  type="text"
                  placeholder="Question Label"
                  value={question.label}
                  onChange={(e) => updateQuestion(question.id, { label: e.target.value })}
                  className="w-full p-2 border rounded mb-2"
                />

                <label className="flex items-center mb-3">
                  <input
                    type="checkbox"
                    checked={question.required}
                    onChange={(e) => updateQuestion(question.id, { required: e.target.checked })}
                    className="mr-2"
                  />
                  Required
                </label>

                <div className="border-t pt-3">
                  <label className="flex items-center mb-2">
                    <input
                      type="checkbox"
                      checked={question.conditionalLogic.enabled}
                      onChange={(e) => updateQuestion(question.id, {
                        conditionalLogic: { ...question.conditionalLogic, enabled: e.target.checked }
                      })}
                      className="mr-2"
                    />
                    Enable Conditional Logic
                  </label>

                  {question.conditionalLogic.enabled && (
                    <div className="ml-6 space-y-2">
                      <select
                        value={question.conditionalLogic.dependsOn}
                        onChange={(e) => updateQuestion(question.id, {
                          conditionalLogic: { ...question.conditionalLogic, dependsOn: e.target.value }
                        })}
                        className="w-full p-2 border rounded"
                      >
                        <option value="">Depends on question...</option>
                        {formDefinition.questions
                          .filter(q => q.id !== question.id)
                          .map(q => (
                            <option key={q.id} value={q.id}>{q.label || q.fieldName}</option>
                          ))}
                      </select>

                      <select
                        value={question.conditionalLogic.condition}
                        onChange={(e) => updateQuestion(question.id, {
                          conditionalLogic: { ...question.conditionalLogic, condition: e.target.value }
                        })}
                        className="w-full p-2 border rounded"
                      >
                        <option value="equals">Equals</option>
                        <option value="notEquals">Not Equals</option>
                        <option value="contains">Contains</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Value"
                        value={question.conditionalLogic.value}
                        onChange={(e) => updateQuestion(question.id, {
                          conditionalLogic: { ...question.conditionalLogic, value: e.target.value }
                        })}
                        className="w-full p-2 border rounded"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}

            <button onClick={addQuestion} className="w-full py-3 bg-green-500 text-white rounded mb-4 hover:bg-green-600">
              <Plus className="inline w-5 h-5 mr-2" />
              Add Question
            </button>

            <button onClick={saveForm} className="w-full py-3 bg-indigo-600 text-white rounded hover:bg-indigo-700">
              <Save className="inline w-5 h-5 mr-2" />
              Save Form
            </button>
          </div>
        )}

        {view === 'fill' && (
          <div>
            {!selectedForm ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedForms.map(form => (
                  <div key={form._id} className="bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition"
                    onClick={() => setSelectedForm(form)}>
                    <h3 className="text-xl font-bold mb-2">{form.name}</h3>
                    <p className="text-gray-600">{form.questions.length} questions</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-6">
                <button onClick={() => { setSelectedForm(null); setFormResponse({}); }}
                  className="mb-4 text-indigo-600 hover:underline">
                  ← Back to forms
                </button>
                <h2 className="text-2xl font-bold mb-6">{selectedForm.name}</h2>

                {selectedForm.questions.filter(shouldShowQuestion).map(question => (
                  <div key={question.id} className="mb-4">
                    <label className="block font-medium mb-2">
                      {question.label || question.fieldName}
                      {question.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <input
                      type="text"
                      value={formResponse[question.id] || ''}
                      onChange={(e) => setFormResponse({ ...formResponse, [question.id]: e.target.value })}
                      className="w-full p-3 border rounded"
                      required={question.required}
                    />
                  </div>
                ))}

                <button onClick={submitFormResponse}
                  className="w-full py-3 bg-indigo-600 text-white rounded hover:bg-indigo-700 mt-4">
                  Submit Response
                </button>
              </div>
            )}
          </div>
        )}

        {view === 'responses' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-2xl font-bold mb-6">All Responses</h2>
            {responses.map(response => (
              <div key={response._id} className="border rounded p-4 mb-4">
                <div className="flex justify-between mb-2">
                  <span className="font-bold">{response.formId?.name || 'Unknown Form'}</span>
                  <span className="text-sm text-gray-500">
                    {new Date(response.submittedAt).toLocaleString()}
                  </span>
                </div>
                <div className="space-y-1">
                  {Object.entries(response.answers).map(([key, value]) => (
                    <div key={key} className="text-sm">
                      <span className="font-medium">{key}:</span> {value}
                    </div>
                  ))}
                </div>
                {response.airtableRecordId && (
                  <div className="mt-2 text-xs text-green-600">
                    ✓ Synced to Airtable (ID: {response.airtableRecordId})
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}