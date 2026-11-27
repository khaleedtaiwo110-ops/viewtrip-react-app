
import React, { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://view-trip-travels-app.onrender.com";

const emptyForm = {
  country: "",
  nationality: "Nigeria",
  visaStatus: "Visa Free",
  visaType: "",
  permittedStay: "",
  visaFee: "",
  processingTime: "",
  requirements: "",
  notes: "",
  sourceUrl: "",
  isPublished: true,
};

function VisaManagement() {
  const [visas, setVisas] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchVisas = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/visas/admin/all`, {
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load visa records.");
      }

      setVisas(data.visas || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisas();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      ...form,
      requirements: form.requirements
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/api/visas/${editingId}`
          : `${API_URL}/api/visas`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save visa record.");
      }

      resetForm();
      await fetchVisas();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (visa) => {
    setEditingId(visa._id);

    setForm({
      country: visa.country || "",
      nationality: visa.nationality || "Nigeria",
      visaStatus: visa.visaStatus || "Visa Free",
      visaType: visa.visaType || "",
      permittedStay: visa.permittedStay || "",
      visaFee: visa.visaFee || "",
      processingTime: visa.processingTime || "",
      requirements: (visa.requirements || []).join("\n"),
      notes: visa.notes || "",
      sourceUrl: visa.sourceUrl || "",
      isPublished: visa.isPublished ?? true,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this visa record?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/visas/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete visa record.");
      }

      await fetchVisas();
    } catch (err) {
      setError(err.message);
    }
  };

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-3 py-2.5 outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Visa Management
        </h1>
        <p className="text-gray-500 mt-1">
          Manage visa information displayed on the ViewTrip website.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-gray-200 p-6 space-y-5"
      >
        <h2 className="text-lg font-semibold">
          {editingId ? "Edit Visa Record" : "Add New Visa Record"}
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Destination Country *
            </label>
            <input
              className={inputClass}
              name="country"
              value={form.country}
              onChange={handleChange}
              placeholder="e.g. Ghana"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Passport Nationality *
            </label>
            <input
              className={inputClass}
              name="nationality"
              value={form.nationality}
              onChange={handleChange}
              placeholder="e.g. Nigeria"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Visa Status *
            </label>
            <select
              className={inputClass}
              name="visaStatus"
              value={form.visaStatus}
              onChange={handleChange}
              required
            >
              <option>Visa Free</option>
              <option>Visa on Arrival</option>
              <option>eVisa</option>
              <option>Visa Required</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Visa Type
            </label>
            <input
              className={inputClass}
              name="visaType"
              value={form.visaType}
              onChange={handleChange}
              placeholder="e.g. Tourist Visa"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Permitted Stay
            </label>
            <input
              className={inputClass}
              name="permittedStay"
              value={form.permittedStay}
              onChange={handleChange}
              placeholder="e.g. 90 days"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Visa Fee
            </label>
            <input
              className={inputClass}
              name="visaFee"
              value={form.visaFee}
              onChange={handleChange}
              placeholder="e.g. Free or USD 50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Processing Time
            </label>
            <input
              className={inputClass}
              name="processingTime"
              value={form.processingTime}
              onChange={handleChange}
              placeholder="e.g. 5 working days"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Official Information Source URL
            </label>
            <input
              className={inputClass}
              name="sourceUrl"
              type="url"
              value={form.sourceUrl}
              onChange={handleChange}
              placeholder="https://..."
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Entry Requirements
          </label>
          <textarea
            className={inputClass}
            name="requirements"
            value={form.requirements}
            onChange={handleChange}
            rows={5}
            placeholder={"Valid passport\nReturn ticket\nProof of accommodation"}
          />
          <p className="text-xs text-gray-500 mt-1">
            Enter each requirement on a separate line.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Additional Notes
          </label>
          <textarea
            className={inputClass}
            name="notes"
            value={form.notes}
            onChange={handleChange}
            rows={3}
            placeholder="Additional information..."
          />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isPublished"
            checked={form.isPublished}
            onChange={handleChange}
          />
          Publish this record on the public website
        </label>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editingId
              ? "Update Visa"
              : "Add Visa"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-gray-300 px-5 py-2.5 rounded-lg"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">
          Existing Visa Records ({visas.length})
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading visa records...</p>
        ) : visas.length === 0 ? (
          <p className="text-gray-500">No visa records found yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Country</th>
                  <th className="p-3">Nationality</th>
                  <th className="p-3">Visa Status</th>
                  <th className="p-3">Visibility</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {visas.map((visa) => (
                  <tr key={visa._id} className="border-t">
                    <td className="p-3 font-medium">{visa.country}</td>
                    <td className="p-3">{visa.nationality}</td>
                    <td className="p-3">{visa.visaStatus}</td>
                    <td className="p-3">
                      {visa.isPublished ? "Published" : "Draft"}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(visa)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(visa._id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default VisaManagement;
