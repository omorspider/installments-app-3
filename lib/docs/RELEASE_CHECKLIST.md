# Release Checklist

## Security
- [ ] Firestore rules deployed (owner-only / staff if enabled)
- [ ] No DEV buttons visible (Backfill)
- [ ] No auth.currentUser usage in pages (useEffectiveUid/useAuthUid only)

## Data Integrity
- [ ] All installments have ownerId/customerId/planId
- [ ] Plans have ownerId
- [ ] Archive flow tested (customer/plan cascades)

## UX
- [ ] Offline safety: disables write actions + shows toast
- [ ] No alert()/confirm() in production flows
- [ ] Mobile layout OK (buttons wrap, lists readable)

## Performance
- [ ] Due and installments lists paginated if large
- [ ] Mapping cache applied (customers/plans names)

## Backup
- [ ] Export backup JSON works
- [ ] CSV export works (if enabled)

## Smoke Test
1) Login
2) Create customer
3) Create plan + auto installments
4) Mark paid from list/details/due
5) Dashboard counts update
6) Archive & restore works