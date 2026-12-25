import Link from 'next/link'
import PublicImage from './PublicImage'
import FuturePuppyLink from './FuturePuppyLink'

type HomeHeroProps = {
  imageUrl?: string | null
  preview?: boolean
  planningAhead?: boolean
  hasArchive?: boolean
}

export default function HomeHero({imageUrl, preview = false, planningAhead = false, hasArchive = false}: HomeHeroProps) {
  // Replace only the pre-release CMS photograph; future Sanity selections remain editable.
  const legacyHero = 'https://cdn.sanity.io/images/3glz6dkx/production/bd64e3600d604b26c9be93461487adc79922acb2-3787x2580.jpg'
  const original = preview || !imageUrl || imageUrl === legacyHero
  const source = original ? '/design-preview/IMG_6731.JPEG' : imageUrl

  return <section className="home-hero home-hero-proposal" aria-labelledby="home-title">
    {source ? <PublicImage
      src={source}
      sizes="100vw"
      alt={original ? 'Two cream-colored FluffyTail Shih Tzu puppies sitting together outdoors' : 'A home-raised FluffyTail Shih Tzu puppy'}
      width={original ? 2048 : undefined}
      height={original ? 1536 : undefined}
      loading="eager"
      fetchPriority="high"
    /> : null}
    <div className="hero-content">
      <h1 id="home-title">FluffyTail<span>Shih Tzu</span></h1>
      <p className="hero-tagline">Tiny Paws, Big Love</p>
      <div className={hasArchive ? 'hero-actions hero-puppy-actions' : 'hero-actions'}>
        {planningAhead && hasArchive ? null : <Link href={planningAhead ? '/upcoming-litters' : '/available-puppies'} className="brand-button">
          {planningAhead ? 'See upcoming litters' : 'Meet our puppies'} <span aria-hidden="true">&rarr;</span>
        </Link>}
        {hasArchive ? <Link className="brand-button" href="/available-puppies#past-litters">
          See past puppies <span aria-hidden="true">&rarr;</span>
        </Link> : <Link className="hero-secondary" href="/about">Meet Jeanne</Link>}
        {planningAhead && hasArchive ? <FuturePuppyLink /> : null}
      </div>
    </div>
  </section>
}
