
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api";

const initialForm = {
  title: "",
  description: "",
  venue: "",
  eventDate: "",
  capacity: "",
  bookingMode: "general",
};

function toDateTimeLocal(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function CreateEvent() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(id);

  const [form, setForm] = useState(initialForm);
  const [selectedImage, setSelectedImage] = useState(null);
  const [currentImage, setCurrentImage] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // =====================================
  // LOAD EVENT WHEN EDITING
  // =====================================

  useEffect(() => {
    if (!isEditing) return;

    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError("");

      try {
        const result = await apiRequest("/events");

        const event = (result.events || []).find(
          (item) => String(item.id) === String(id)
        );

        if (!event) {
          throw new Error(
            "Event not found or you do not have permission to edit it."
          );
        }

        if (!active) return;

        setForm({
          title: event.title || "",
          description: event.description || "",
          venue: event.venue || "",
          eventDate: toDateTimeLocal(event.event_date),
          capacity: String(event.capacity || ""),
          bookingMode: event.booking_mode || "general",
        });

        setCurrentImage(event.image_url || "");
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [id, isEditing]);

  // =====================================
  // FORM INPUT HANDLING
  // =====================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // =====================================
  // IMAGE SELECTION
  // =====================================

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // =====================================
  // FORM SUBMISSION
  // =====================================

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (
      !form.title.trim() ||
      !form.description.trim() ||
      !form.venue.trim() ||
      !form.eventDate ||
      !form.capacity
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const capacity = Number(form.capacity);

    if (!Number.isInteger(capacity) || capacity <= 0) {
      setError("Capacity must be a positive whole number.");
      return;
    }

    const eventDate = new Date(form.eventDate);

    if (Number.isNaN(eventDate.getTime())) {
      setError("Please enter a valid event date and time.");
      return;
    }

    if (eventDate <= new Date()) {
      setError("Please select a future event date and time.");
      return;
    }

    const formData = new FormData();

    formData.append("title", form.title.trim());
    formData.append("description", form.description.trim());
    formData.append("venue", form.venue.trim());
    formData.append("eventDate", eventDate.toISOString());
    formData.append("capacity", String(capacity));
    formData.append("bookingMode", form.bookingMode);

    if (selectedImage) {
      formData.append("image", selectedImage);
    }

    setSubmitting(true);

    try {
      if (isEditing) {
        await apiRequest(`/events/${id}`, {
          method: "PUT",
          body: formData,
        });
      } else {
        await apiRequest("/events", {
          method: "POST",
          body: formData,
        });
      }

      navigate("/organizer/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // LOADING STATE
  // =====================================

  if (loading) {
    return (
      <main className="organizer-page">
        <div className="organizer-page-container">
          <p className="loading-message">
            Loading event information...
          </p>
        </div>
      </main>
    );
  }

  // =====================================
  // CREATE / EDIT FORM
  // =====================================

  return (
    <main className="organizer-page">
      <div className="organizer-page-container create-event-container">

        <Link
          to="/organizer/dashboard"
          className="event-back-link"
        >
          ← Back to Organizer Dashboard
        </Link>

        <div className="create-event-heading">
          <span className="eyebrow">
            ORGANIZER WORKSPACE
          </span>

          <h1>
            {isEditing ? "Edit Event" : "Create a New Event"}
          </h1>

          <p>
            {isEditing
              ? "Update your event information and save your changes."
              : "Add your event details so attendees can discover and book tickets."}
          </p>
        </div>

        {error && (
          <div className="create-event-error" role="alert">
            {error}
          </div>
        )}

        <form
          className="create-event-form"
          onSubmit={handleSubmit}
        >

          {/* BASIC INFORMATION */}

          <section className="create-event-section">
            <div className="create-event-section-heading">
              <h2>Event information</h2>
              <p>Provide the main details about your event.</p>
            </div>

            <div className="create-event-field">
              <label htmlFor="event-title">
                Event title *
              </label>

              <input
                id="event-title"
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Annual Technology Fest"
                maxLength={150}
                required
              />
            </div>

            <div className="create-event-field">
              <label htmlFor="event-description">
                Event description *
              </label>

              <textarea
                id="event-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe what attendees can expect..."
                rows={5}
                required
              />
            </div>

            <div className="create-event-field">
              <label htmlFor="event-venue">
                Venue *
              </label>

              <input
                id="event-venue"
                type="text"
                name="venue"
                value={form.venue}
                onChange={handleChange}
                placeholder="Enter event location"
                maxLength={200}
                required
              />
            </div>
          </section>

          {/* DATE AND CAPACITY */}

          <section className="create-event-section">
            <div className="create-event-section-heading">
              <h2>Date and capacity</h2>
              <p>Set the event schedule and number of available seats.</p>
            </div>

            <div className="create-event-two-columns">
              <div className="create-event-field">
                <label htmlFor="event-date">
                  Event date and time *
                </label>

                <input
                  id="event-date"
                  type="datetime-local"
                  name="eventDate"
                  value={form.eventDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="create-event-field">
                <label htmlFor="event-capacity">
                  Total capacity *
                </label>

                <input
                  id="event-capacity"
                  type="number"
                  name="capacity"
                  value={form.capacity}
                  onChange={handleChange}
                  placeholder="Example: 100"
                  min="1"
                  step="1"
                  required
                />
              </div>
            </div>
          </section>

          {/* BOOKING MODE */}

          <section className="create-event-section">
            <div className="create-event-section-heading">
              <h2>Ticket booking type</h2>
              <p>Choose how attendees will reserve their tickets.</p>
            </div>

            <div className="booking-mode-options">
              <label
                className={
                  form.bookingMode === "general"
                    ? "booking-mode-option selected"
                    : "booking-mode-option"
                }
              >
                <input
                  type="radio"
                  name="bookingMode"
                  value="general"
                  checked={form.bookingMode === "general"}
                  onChange={handleChange}
                />

                <span className="booking-mode-radio"></span>

                <span>
                  <strong>General admission</strong>
                  <small>
                    Attendees select the number of tickets.
                    Seats are not individually selected.
                  </small>
                </span>
              </label>

              <label
                className={
                  form.bookingMode === "reserved"
                    ? "booking-mode-option selected"
                    : "booking-mode-option"
                }
              >
                <input
                  type="radio"
                  name="bookingMode"
                  value="reserved"
                  checked={form.bookingMode === "reserved"}
                  onChange={handleChange}
                />

                <span className="booking-mode-radio"></span>

                <span>
                  <strong>Reserved seating</strong>
                  <small>
                    Attendees choose individual available seats
                    from the seat map.
                  </small>
                </span>
              </label>
            </div>
          </section>

          {/* EVENT IMAGE */}

          <section className="create-event-section">
            <div className="create-event-section-heading">
              <h2>Event image</h2>
              <p>
                Upload a JPG, PNG, or WebP image. Maximum size: 5 MB.
              </p>
            </div>

            {(imagePreview || currentImage) && (
              <div className="create-event-image-preview">
                <img
                  src={
                    imagePreview ||
                    (currentImage.startsWith("http")
                      ? currentImage
                      : `http://localhost:5000${currentImage}`)
                  }
                  alt="Event preview"
                />
              </div>
            )}

            <label className="create-event-upload">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
              />

              <span className="create-event-upload-icon">
                ↑
              </span>

              <strong>
                {selectedImage
                  ? selectedImage.name
                  : currentImage
                    ? "Choose a different image"
                    : "Choose an event image"}
              </strong>

              <small>
                Click to browse your device
              </small>
            </label>
          </section>

          {/* ACTIONS */}

          <div className="create-event-actions">
            <Link
              to="/organizer/dashboard"
              className="secondary-button"
            >
              Cancel
            </Link>

            <button
              type="submit"
              className="primary-button"
              disabled={submitting}
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Event"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default CreateEvent;
