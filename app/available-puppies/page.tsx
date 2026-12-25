export const revalidate = 60

import '../home.css'
import './available.css'
import {pageDescriptions} from '@/lib/public-copy'
import Link from 'next/link'
import FuturePuppyLink from '../components/FuturePuppyLink'
import {getInventory} from '@/sanity/lib/inventory'
import {canInquireAboutPuppy, formatDate, getPublicLitterGroups, getPuppiesForLitter, getAvailablePuppiesForLitter, getReadyDate} from '@/lib/inventory'
import LitterTile from '../components/LitterTile'
import PuppyCard from '../components/PuppyCard'
import PriceDetails from '../components/PriceDetails'
import PublicImage from '../components/PublicImage'
import {getPuppyProfilePortrait} from '@/lib/puppy-portraits'

import {publicPageMetadata} from '@/lib/seo'
export const metadata = publicPageMetadata({title: 'Available Puppies', description:pageDescriptions.available, path: '/available-puppies'})

export default async function AvailablePuppiesPage() {
  const {litters, puppies} = await getInventory()
  const {activeLitters, pastLitters} = getPublicLitterGroups(litters, puppies)
  const availableCount = puppies.filter(canInquireAboutPuppy).length

  return (
    <main className="wrap available-page">
      <header className="available-intro">
        <div><p className="eyebrow">Meet our puppies</p>
          <h1 className="h1">Available Puppies</h1>
          <p className="lead">{availableCount
            ? 'Take a closer look at each puppy’s photos and details. If one catches your eye, Jeanne can tell you more.'
            : 'No puppies are currently available. Tell Jeanne when you’re hoping to bring one home.'}</p>
        </div>
        {availableCount > 0 ? <p className="available-count">
          <span>{activeLitters.length} current litter{activeLitters.length === 1 ? '' : 's'}</span>
          <span>{availableCount} available {availableCount === 1 ? 'puppy' : 'puppies'}</span>
        </p> : null}
      </header>

      {availableCount ? <p className="sublead">Jeanne will confirm pickup timing with you.</p> : (
        <section className="available-empty">
          <h2>Looking for the next litter?</h2>
          <div className="ctaRow">
            <FuturePuppyLink />
            <Link className="text-link" href="/upcoming-litters">See upcoming litters <span aria-hidden="true">&rarr;</span></Link>
          </div>
        </section>
      )}
      {activeLitters.map(litter => {
        const members = getAvailablePuppiesForLitter(puppies, litter._id)
        const born = formatDate(litter.birthDate)
        const ready = getReadyDate(litter.birthDate)
        return <section className="available-litter" key={litter._id} data-litter-id={litter._id}>
          <header className="available-litter-heading">
            <div>
              <h2>{litter.title || 'Current litter'}</h2>
              <ul className="available-litter-facts" aria-label="Litter details">
                <li>{born ? `Born ${born}` : 'Birth date to be confirmed'}</li>
                {members.length && ready ? <li>Estimated ready date: {ready}</li> : null}
                <li>{members.length} available {members.length === 1 ? 'puppy' : 'puppies'}</li>
              </ul>
              {litter.summary ? <p className="available-litter-summary">{litter.summary}</p> : null}
            </div>
            <div className="available-litter-pricing"><PriceDetails name={litter.title || 'Current litter'} pricing={{litterPrice:litter.price,litterDeposit:litter.deposit}} pricingStatus={litter.pricingStatus} context="litter" /></div>
          </header>
          {members.length ? <div className="puppyGrid">
            {members.map(puppy => <PuppyCard key={puppy._id} puppy={puppy} browsing />)}
          </div> : null}
          {!members.length && availableCount > 0 ? <p className="available-empty-litter">No puppies from this litter are currently available.</p> : null}
        </section>
      })}
      {pastLitters.length ? <section id="past-litters" className="available-archive" aria-labelledby="past-litters-title">
        <h2 id="past-litters-title">Past litters</h2><p>Choose a litter to see each puppy’s photos and details. Prices are from the time of that litter.</p>
        {pastLitters.map(litter => {
          const members = getPuppiesForLitter(puppies, litter._id)
          const cover = members.find(puppy => puppy.photoUrl)
          const photo = cover && (getPuppyProfilePortrait(cover) || cover.photoUrl)
          return <details className="available-past-litter" key={litter._id} data-past-litter-id={litter._id}>
            <summary><span className="available-past-summary">
              {photo ? <PublicImage className="past-puppy-preview" src={photo} sizes="72px" width={72} height={72} alt="" /> : null}
              <span>{litter.title || 'Past litter'}</span>
              <span>{members.length} {members.length === 1 ? 'puppy' : 'puppies'}</span>
            </span></summary>
            <div className="available-past-overview"><LitterTile litter={litter} photoSizes="(max-width: 380px) calc(100vw - 42px), 338px" /></div>
            {members.length ? <div className="puppyGrid">{members.map(puppy => <PuppyCard key={puppy._id} puppy={puppy} />)}</div> : <p>No individual puppy profiles have been added for this litter yet.</p>}
          </details>
        })}
      </section> : null}
    </main>
  )
}
