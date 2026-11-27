
import React, { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "https://view-trip-travels-app.onrender.com";

const emptyForm = {
  title: "",
  location: "",
  duration: "",
  price: "",
  description: "",
};

function TourManagement() {
  const [tours, setTours] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchTours = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/destinations/admin/all`,
        { credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load tour packages.");
      }

      setTours(data.destinations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTours();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setImage(null);
    setEditingId(null);

    const fileInput = document.getElementById("tour-image");
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    if (!editingId && !image) {
      setError("Please select an image for the tour package.");
      setSaving(false);
      return;
    }

    const payload = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      payload.append(key, value);
    });

    if (image) {
      payload.append("image", image);
    }

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/api/destinations/${editingId}`
          : `${API_URL}/api/destinations`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          body: payload,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || data.error || "Unable to save tour package."
        );
      }

      resetForm();
      await fetchTours();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (tour) => {
    setEditingId(tour._id);

    setForm({
      title: tour.title || "",
      location: tour.location || "",
      duration: tour.duration || "",
      price: tour.price || "",
      description: tour.description || "",
    });

    setImage(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this tour package?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/destinations/${id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete tour package.");
      }

      await fetchTours();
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
          Tour Management
        </h1>
        <p className="text-gray-500 mt-1">
          Manage tour packages displayed on the ViewTrip website.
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
          {editingId ? "Edit Tour Package" : "Add New Tour Package"}
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">
              Tour Title *
            </label>
            <input
              className={inputClass}
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Zanzibar Beach Escape"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Destination *
            </label>
            <input
              className={inputClass}
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="e.g. Tanzania"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Duration *
            </label>
            <input
              className={inputClass}
              name="duration"
              value={form.duration}
              onChange={handleChange}
              placeholder="e.g. 5 Days/4 Nights"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Price *
            </label>
            <input
              className={inputClass}
              name="price"
              value={form.price}
              onChange={handleChange}
              placeholder="e.g. ₦1,500,000"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Tour Description *
          </label>
          <textarea
            className={inputClass}
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={5}
            placeholder="Describe the tour experience..."
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Tour Image {!editingId && "*"}
          </label>
          <input
            id="tour-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setImage(e.target.files[0] || null)}
            required={!editingId}
            className={inputClass}
          />

          {editingId && (
            <p className="text-xs text-gray-500 mt-1">
              Leave empty to keep the existing image.
            </p>
          )}

          {image && (
            <p className="text-sm text-gray-600 mt-2">
              Selected: {image.name}
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editingId
              ? "Update Tour"
              : "Add Tour"}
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
          Existing Tour Packages ({tours.length})
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading tour packages...</p>
        ) : tours.length === 0 ? (
          <p className="text-gray-500">No tour packages found yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Image</th>
                  <th className="p-3">Tour</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {tours.map((tour) => (
                  <tr key={tour._id} className="border-t">
                    <td className="p-3">
                      <img
                        src={tour.image}
                        alt={tour.title}
                        className="w-16 h-12 object-cover rounded"
                      />
                    </td>
                    <td className="p-3 font-medium">{tour.title}</td>
                    <td className="p-3">{tour.location}</td>
                    <td className="p-3">{tour.duration}</td>
                    <td className="p-3">{tour.price}</td>
                    <td className="p-3">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(tour)}
                          className="text-blue-600 hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(tour._id)}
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

export default TourManagement;
