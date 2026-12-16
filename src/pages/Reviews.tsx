import { Search, Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navbar } from '../components/Navbar'
import '../components/site.css'
import { api } from '../lib/api'

type ReviewItem = {
  id: string
  rating: number
  comment: string | null
  createdAt: string
  user: { name: string }
  service: { name: string }
}

type ReviewsResponse = {
  data: ReviewItem[]
  pagination: { page: number; totalPages: number; total: number }
}

export function Reviews() {
  const [reviews, setReviews] = useState<ReviewItem[]>([])
  const [search, setSearch] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [rating, setRating] = useState('all')
  const [page, setPage] = useState(1)
  const [requestVersion, setRequestVersion] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ page: String(page), pageSize: '10' })
    if (rating !== 'all') params.set('rating', rating)
    if (appliedSearch) params.set('search', appliedSearch)
    api<ReviewsResponse>(`/api/v1/reviews?${params.toString()}`)
      .then((response) => {
        if (!Array.isArray(response.data) || !response.pagination) throw new Error('Invalid reviews response')
        if (!active) return
        setReviews((current) => page === 1 ? response.data : [...current, ...response.data])
        setTotalPages(response.pagination.totalPages)
        setTotal(response.pagination.total)
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load reviews')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [appliedSearch, page, rating, requestVersion])

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPage(1)
    setReviews([])
    setLoading(true)
    setError('')
    setAppliedSearch(search.trim())
    setRequestVersion((current) => current + 1)
  }

  const changeRating = (value: string) => {
    setPage(1)
    setReviews([])
    setLoading(true)
    setError('')
    setRating(value)
  }

  return (
    <div className="page">
      <Navbar />
      <main className="reviews-page">
        <header className="reviews-header">
          <span className="section-kicker">Customer feedback</span>
          <h1>Reviews from Khedma customers</h1>
          <p>Read feedback linked to completed home services.</p>
        </header>
        <form className="reviews-filters" role="search" onSubmit={submitSearch}>
          <div className="reviews-search-field">
            <label htmlFor="review-search">Search reviews</label>
            <div className="reviews-search-row">
              <input id="review-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by service, customer, or comment" />
              <button type="submit"><Search size={17} /> Search</button>
            </div>
          </div>
          <div className="review-rating-field">
            <label htmlFor="review-rating">Rating</label>
            <select id="review-rating" value={rating} onChange={(event) => changeRating(event.target.value)}>
              <option value="all">All ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </div>
        </form>

        <p className="reviews-count" aria-live="polite">{total} {total === 1 ? 'review' : 'reviews'}</p>
        {loading && reviews.length === 0 && <p role="status">Loading reviews...</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {!loading && !error && reviews.length === 0 && (
          <div className="empty-state reviews-empty" role="status">
            <h2>No reviews match yet</h2>
            <p>Reviews appear after a customer leaves feedback on a completed booking.</p>
          </div>
        )}
        <div className="reviews-list">
          {reviews.map((review) => (
            <article className="review-card" key={review.id}>
              <div className="review-card-top">
                <h2>{review.service.name}</h2>
                <span className="review-rating" aria-label={`${review.rating} out of 5 stars`}>
                  <Star size={16} fill="currentColor" aria-hidden="true" /> {review.rating}/5
                </span>
              </div>
              <p>{review.comment || 'The customer did not leave a written comment.'}</p>
              <div className="review-attribution">
                <strong>{review.user.name}</strong>
                <time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString()}</time>
              </div>
            </article>
          ))}
        </div>
        {page < totalPages && (
          <button className="reviews-load-more" type="button" disabled={loading} onClick={() => {
            setLoading(true)
            setPage((current) => current + 1)
          }}>
            {loading ? 'Loading...' : 'Load more reviews'}
          </button>
        )}
      </main>
    </div>
  )
}
