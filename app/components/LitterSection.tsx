import PuppyCard from './PuppyCard'
import {tryPricing} from '@/lib/pricing'
import {formatCurrency, formatDate, getAvailablePuppiesForLitter, type Litter, type Puppy} from '@/lib/inventory'

export default function LitterSection({litter, puppies}: {litter: Litter; puppies: Puppy[]}) {
  const members = getAvailablePuppiesForLitter(puppies, litter._id)
  // Keep new litter announcements visible before individual profiles are posted.
  if (!members.length && puppies.some(puppy => puppy.litterId === litter._id)) return null
  const pricing = tryPricing({litterPrice: litter.price, litterDeposit: litter.deposit})
  const born = formatDate(litter.birthDate)
  return (
    <section className="litter-section" data-litter-id={litter._id}>
      <div>
        <h2>{litter.title || 'Current litter'}</h2>
        <p className="lead" style={{margin: 0}}>
          {born ? `Born ${born}` : 'Birth date to be confirmed'}
          {typeof litter.girlsCount === 'number' ? ` • ${litter.girlsCount} ${litter.girlsCount === 1 ? 'girl' : 'girls'}` : ''}
          {typeof litter.boysCount === 'number' ? ` • ${litter.boysCount} ${litter.boysCount === 1 ? 'boy' : 'boys'}` : ''}
        </p>
        {pricing ? <p className="litter-price">
          Litter price: {formatCurrency(pricing.totalCents / 100)}
          {'. A ' + formatCurrency(pricing.depositCents / 100) + ' deposit counts toward the total.'}
          {members.length ? ' See each puppy for its exact price.' : null}
        </p> : null}
        {litter.summary ? <p className="lead" style={{marginTop: '10px', marginBottom: 0}}>{litter.summary}</p> : null}
      </div>
      {members.length ? <div className="puppyGrid">
        {members.map(puppy => <PuppyCard key={puppy._id} puppy={puppy} />)}
      </div> : <p>No puppies from this litter are currently available.</p>}
    </section>
  )
}
