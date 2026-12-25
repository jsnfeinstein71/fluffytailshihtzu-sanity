import Link from 'next/link'

export default function FuturePuppyLink() {
  return <Link className="brand-button" href="/puppy-inquiry?interest=waitlist">Ask about future puppies <span aria-hidden="true">&rarr;</span></Link>
}
