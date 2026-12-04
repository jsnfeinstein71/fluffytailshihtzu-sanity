import '../home.css'
import './verify.css'
import StructuredData from '../components/StructuredData'
import {organizationJsonLd, publicPageMetadata, siteUrl} from '@/lib/seo'

import {goodDogReferralUrl} from '@/lib/good-dog'
const description = 'FluffyTail Shih Tzu is operated by Jeanne Downey in Mobile, Alabama. Our independent website and our Good Dog breeder profile represent the same breeder.'

export const metadata = publicPageMetadata({
  title: 'Our website & breeder profile',
  description,
  path: '/verify',
  image: null,
})

export default function VerifyPage() {
  return <main className="wrap verify-page">
    <header>
      <p className="eyebrow">FluffyTail Shih Tzu · Mobile, Alabama</p>
      <h1>Our website &amp; breeder profile</h1>
      <p>{description}</p>
    </header>

    <section aria-labelledby="find-us">
      <h2 id="find-us">Where you can find us</h2>
      <dl>
        <div>
          <dt>Our independent website</dt>
          <dd className="verify-address">{siteUrl}</dd>
        </div>
        <div>
          <dt>Our Good Dog profile</dt>
          <dd>FluffyTail Shih Tzu in Alabama, listed under Jeanne D. in Mobile, AL.</dd>
          <dd className="verify-address">{goodDogReferralUrl}</dd>
        </div>
      </dl>
    </section>

    <section aria-labelledby="purchasing">
      <h2 id="purchasing">Two separate purchasing channels</h2>
      <p>We operate this website and also sell separately through our Good Dog profile. Direct purchases arranged through this website do not go through Good Dog checkout.</p>
      <p>If you applied through Good Dog, please complete your payment there.</p>
    </section>

    <StructuredData data={{
      ...organizationJsonLd,
      description,
      sameAs: [goodDogReferralUrl],
      address: {'@type': 'PostalAddress', addressLocality: 'Mobile', addressRegion: 'AL', addressCountry: 'US'},
    }} />
  </main>
}
