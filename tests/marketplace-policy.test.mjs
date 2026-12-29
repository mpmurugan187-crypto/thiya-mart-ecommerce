import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateCommission, commissionTaxPreviewEnabled, getCheckoutMode, getVerificationMode } from '../src/lib/marketplace-policy.ts'

const testKeys = { RAZORPAY_KEY_ID: 'rzp_test_example', RAZORPAY_KEY_SECRET: 'dummy' }
const liveKeys = { RAZORPAY_KEY_ID: 'rzp_live_example', RAZORPAY_KEY_SECRET: 'dummy' }

test('checkout is disabled without valid credentials or explicit live approval', () => {
  assert.equal(getCheckoutMode({}), 'disabled')
  assert.equal(getCheckoutMode(liveKeys), 'disabled')
  assert.equal(getCheckoutMode({ RAZORPAY_KEY_ID: 'rzp_test_replace_me', RAZORPAY_KEY_SECRET: 'replace_me', THIYA_STAGING_MODE: 'true' }), 'disabled')
  assert.equal(getCheckoutMode({ ...liveKeys, THIYA_ENABLE_LIVE_PAYMENTS: 'true' }), 'live')
})

test('test keys cannot start payments outside staging, live keys cannot start payments inside staging', () => {
  assert.equal(getCheckoutMode(testKeys), 'disabled')
  assert.equal(getCheckoutMode({ ...testKeys, THIYA_ENABLE_LIVE_PAYMENTS: 'true' }), 'disabled')
  assert.equal(getCheckoutMode({ ...testKeys, THIYA_STAGING_MODE: 'true' }), 'test')
  assert.equal(getCheckoutMode({ ...liveKeys, THIYA_STAGING_MODE: 'true', THIYA_ENABLE_LIVE_PAYMENTS: 'true' }), 'disabled')
  assert.equal(getVerificationMode(testKeys), 'disabled')
  assert.equal(getVerificationMode({ ...testKeys, THIYA_STAGING_MODE: 'true' }), 'test')
  assert.equal(getVerificationMode({ ...liveKeys, THIYA_STAGING_MODE: 'true' }), 'disabled')
  assert.equal(getVerificationMode(liveKeys), 'live')
})

test('production commission remains 5% without additional provisional tax', () => {
  assert.equal(commissionTaxPreviewEnabled({}), false)
  assert.equal(commissionTaxPreviewEnabled({ THIYA_COMMISSION_TAX_PREVIEW: 'true' }), false)
  assert.equal(commissionTaxPreviewEnabled({ THIYA_STAGING_MODE: 'true', THIYA_COMMISSION_TAX_PREVIEW: 'true' }), true)
  assert.deepEqual(calculateCommission(100_000, 0, false), {
    commissionAmount: 5000, commissionTaxAmount: 0, platformBorneCommissionTaxAmount: 0, sellerAmount: 95000,
  })
})

test('staging preview allocates below threshold to seller and threshold-reaching sale to platform', () => {
  assert.deepEqual(calculateCommission(100_000, 0, true), {
    commissionAmount: 5000, commissionTaxAmount: 900, platformBorneCommissionTaxAmount: 0, sellerAmount: 94100,
  })
  assert.deepEqual(calculateCommission(100_000, 9_995_000, true), {
    commissionAmount: 5000, commissionTaxAmount: 900, platformBorneCommissionTaxAmount: 900, sellerAmount: 95000,
  })
  assert.equal(calculateCommission(100_000, 10_000_000, true).sellerAmount, 95000)
})
