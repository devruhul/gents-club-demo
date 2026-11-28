const reviews = [
  { quote: '“Exactly what I asked for. Great attention to detail and a relaxed atmosphere.”', name: 'Alex R.' },
  { quote: '“Easy to book, welcoming team and consistently sharp cuts. Highly recommend.”', name: 'Daniel M.' },
  { quote: '“Best beard tidy I\'ve had in ages. I\'ll definitely be coming back.”', name: 'Sam K.' },
]

export function ReviewsSection() {
  return <section className="section reviews-section" id="reviews">
    <div className="section-kicker">05 / KIND WORDS</div>
    <div className="section-heading">
      <h2>Don't just take<br /><em>our word for it.</em></h2>
      <div className="review-score"><div>★★★★★</div><b>4.9 / 5</b><small>Illustrative demo rating</small></div>
    </div>
    <div className="review-grid">
      {reviews.map(review => <article key={review.name}><div>★★★★★</div><p>{review.quote}</p><b>{review.name}</b><small>Regular customer · Demo review</small></article>)}
    </div>
    <p className="fine-print">Testimonials and ratings are fictional placeholders. Replace with genuine, permission-approved customer reviews before launch.</p>
  </section>
}
