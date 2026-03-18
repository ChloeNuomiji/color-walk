import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOTAL_MOMENTS = 5
const PHOTO_SLOTS = Array.from({ length: TOTAL_MOMENTS }, (_, index) => index)
const SESSION_ID = import.meta.env.VITE_DEFAULT_SESSION_ID ?? 'default'

const emptyMoments = PHOTO_SLOTS.map(() => null)

function App() {
  const [dailyColor, setDailyColor] = useState(null)
  const [moments, setMoments] = useState(emptyMoments)
  const [uploadingSlots, setUploadingSlots] = useState([])
  const [loading, setLoading] = useState(true)
  const [photosLoading, setPhotosLoading] = useState(true)
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')

  const hydrateMoments = (photos) => {
    setMoments(() => {
      const nextMoments = [...emptyMoments]

      photos.forEach((photo) => {
        nextMoments[photo.slotIndex] = {
          id: photo.id,
          fileName: photo.originalFilename,
          previewUrl: `${API_BASE_URL}${photo.imageUrl}?updatedAt=${encodeURIComponent(photo.updatedAt)}`,
        }
      })

      return nextMoments
    })
  }

  useEffect(() => {
    let ignore = false

    Promise.all([
      fetch(`${API_BASE_URL}/api/game/daily-color`),
      fetch(`${API_BASE_URL}/api/game/photos?session_id=${SESSION_ID}`),
    ])
      .then(async ([dailyColorRes, photosRes]) => {
        if (!dailyColorRes.ok) {
          throw new Error('Failed to fetch daily color')
        }

        if (!photosRes.ok) {
          throw new Error('Failed to fetch saved photos')
        }

        return Promise.all([dailyColorRes.json(), photosRes.json()])
      })
      .then(([dailyColorData, photosData]) => {
        if (ignore) {
          return
        }

        setDailyColor(dailyColorData)
        hydrateMoments(photosData)
        setLoading(false)
        setPhotosLoading(false)
      })
      .catch((err) => {
        if (ignore) {
          return
        }

        setError(err.message)
        setLoading(false)
        setPhotosLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [])

  const collectedCount = useMemo(
    () => moments.filter((moment) => moment !== null).length,
    [moments],
  )

  const progressPercent = (collectedCount / TOTAL_MOMENTS) * 100
  const isComplete = collectedCount === TOTAL_MOMENTS

  const helperMessage = isComplete
    ? 'You found them all! What a lovely little walk ✨'
    : `${collectedCount} / ${TOTAL_MOMENTS} moments collected 🌼`

  const colorMessage =
    dailyColor?.message ?? 'Take a walk and find this color in your world 🌈'

  const handlePhotoChange = async (slotIndex, file) => {
    if (!file) {
      return
    }

    const previousMoment = moments[slotIndex]
    const localPreviewUrl = URL.createObjectURL(file)

    setUploadError('')
    setUploadingSlots((current) => [...new Set([...current, slotIndex])])
    setMoments((currentMoments) =>
      currentMoments.map((moment, index) =>
        index === slotIndex
          ? {
              ...(moment ?? {}),
              fileName: file.name,
              previewUrl: localPreviewUrl,
              isUploading: true,
            }
          : moment,
      ),
    )

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(
        `${API_BASE_URL}/api/game/photos?session_id=${SESSION_ID}&slot_index=${slotIndex}`,
        {
          method: 'POST',
          body: formData,
        },
      )

      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        throw new Error(payload?.detail ?? 'Failed to upload photo')
      }

      const savedPhoto = await response.json()

      setMoments((currentMoments) =>
        currentMoments.map((moment, index) =>
          index === slotIndex
            ? {
                id: savedPhoto.id,
                fileName: savedPhoto.originalFilename,
                previewUrl: `${API_BASE_URL}${savedPhoto.imageUrl}?updatedAt=${encodeURIComponent(savedPhoto.updatedAt)}`,
              }
            : moment,
        ),
      )
    } catch (err) {
      setUploadError(err.message)
      setMoments((currentMoments) =>
        currentMoments.map((moment, index) =>
          index === slotIndex ? previousMoment : moment,
        ),
      )
    } finally {
      URL.revokeObjectURL(localPreviewUrl)
      setUploadingSlots((current) => current.filter((index) => index !== slotIndex))
    }
  }

  return (
    <main className="app-shell">
      <div className="app-glow app-glow-left" />
      <div className="app-glow app-glow-right" />

      <section className="mission-panel">
        <header className="mission-header">
          <div>
            <p className="brand">🎨 Color Walk</p>
            <h1>Let&apos;s collect moments in this color 🌱</h1>
          </div>
          <button
            className="ghost-button"
            type="button"
            aria-label="More options"
          >
            •••
          </button>
        </header>

        <div className="mission-layout">
          <section className="mission-board">
            <div className="photo-grid">
              {PHOTO_SLOTS.map((slotIndex) => {
                const moment = moments[slotIndex]
                const isUploading = uploadingSlots.includes(slotIndex)

                return (
                  <label
                    className={`photo-frame${moment ? ' has-photo' : ''}${isUploading ? ' is-uploading' : ''}`}
                    key={slotIndex}
                  >
                    <input
                      accept="image/*"
                      className="photo-input"
                      onChange={(event) =>
                        handlePhotoChange(slotIndex, event.target.files?.[0])
                      }
                      type="file"
                    />

                    {moment ? (
                      <>
                        <img
                          alt={`Collected moment ${slotIndex + 1}`}
                          className="photo-preview"
                          src={moment.previewUrl}
                        />
                        {isUploading ? (
                          <span className="uploading-pill">Saving...</span>
                        ) : null}
                        <span className="replace-pill">Replace photo</span>
                        <span className="plus-badge">+</span>
                      </>
                    ) : (
                      <div className="photo-placeholder">
                        <span className="camera-icon">📷</span>
                        <span className="placeholder-title">
                          {photosLoading
                            ? 'Gathering your walk...'
                            : 'Tap to add a moment ✨'}
                        </span>
                        <span className="placeholder-copy">
                          {photosLoading
                            ? 'Looking for saved treasures'
                            : 'A tiny treasure for today'}
                        </span>
                      </div>
                    )}
                  </label>
                )
              })}
            </div>

            <section className="progress-card">
              <div className="progress-copy">
                <p className="progress-kicker">
                  {isComplete ? 'Mission complete' : 'Collecting progress'}
                </p>
                <p className="progress-text">{helperMessage}</p>
              </div>

              {uploadError ? <p className="upload-error">{uploadError}</p> : null}

              <div
                aria-hidden="true"
                className={`progress-track${isComplete ? ' complete' : ''}`}
              >
                <div
                  className="progress-fill"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </section>
          </section>

          <aside className="sidebar">
            <section className="color-card">
              <p className="eyebrow">Today&apos;s Color</p>

              {loading ? (
                <>
                  <div className="loading-line loading-line-title" />
                  <div className="loading-swatch" />
                  <div className="loading-line" />
                  <div className="loading-line loading-line-short" />
                </>
              ) : error ? (
                <div className="color-card-error">
                  <p>We couldn&apos;t fetch today&apos;s color.</p>
                  <p className="error-detail">{error}</p>
                </div>
              ) : (
                <>
                  <h2>{dailyColor.colorName}</h2>
                  <div
                    className="color-swatch"
                    style={{ backgroundColor: dailyColor.colorHex }}
                  />
                  <p className="color-message">{colorMessage}</p>
                  <p className="encouragement">You&apos;re doing lovely 🌷</p>
                </>
              )}
            </section>

            <section className="note-card">
              <p className="note-title">Little reminder</p>
              <p className="note-copy">
                Each photo can be changed anytime. Keep the ones that feel most
                like your walk.
              </p>
            </section>
          </aside>
        </div>
      </section>
    </main>
  )
}

export default App
