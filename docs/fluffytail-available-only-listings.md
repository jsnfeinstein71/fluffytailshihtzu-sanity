# Available-only public puppy listings — November 14, 2026

## December 10 archive correction

The owner reported that expanding past litters showed a group photo or an empty-looking card without the puppies. The November filter below also hid every archived puppy marked Gone Home. Past litters now show all published, visible members with their original photos, statuses and detail links. Current sales listings still show only Available puppies. Past litter cards omit an empty group-photo area; an archive with no public profiles explains that no profiles have been added. Hidden records and drafts remain excluded, and no CMS records or inquiry/payment rules change.

Regression coverage checks all archive statuses, missing group photos, empty archives, original photo/pricing preservation and current-listing filtering. This correction supersedes the earlier current/past listing rule below.

## Original release

Owner-authorized focused Production correction, based on main `ca1e1cd`. Pending availability/education and test-traffic work is excluded.

Public puppy cards use a shared strict `status === 'available'` display filter on the homepage and current/past litter listings on Available Puppies. Reserved, Hold, Sold, Holdback, Gone Home, unknown and missing statuses do not appear as listing cards. All litter announcements, historical litter facts/photos, pricing dialogs and upcoming selection-position indicators stay in place. When a litter has no available puppies, its public section says so. When none are available overall, Available Puppies uses its existing next-litter invitation and link.

The inventory queries and direct puppy-page queries are unchanged. Shared direct links keep their correct status, photograph, price and inquiry gate. No Sanity mutation, record/status change, payment/reservation action, staff-access change, customer message or photograph replacement is part of this release. Educational photographs are not availability listings and remain unchanged.

Verification covers the actual rendered homepage/listing for every puppy status, inventory retention, direct-page status and inquiry behavior, empty/mixed litters, original pricing, historical litter metadata and upcoming announcements. Desktop/phone browser review and Production readback confirm the deployed result. Read-only inventory fingerprints are compared before/after release; evidence stays outside the repository.
