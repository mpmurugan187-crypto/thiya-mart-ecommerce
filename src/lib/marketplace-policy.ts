// Pure, server-side configuration and accounting helpers. Prices are integer paise.
export type PaymentMode = 'disabled' | 'test' | 'live'
type Environment = Record<string, string | undefined>

function configuredRazorpayMode(env: Environment): PaymentMode {
  const keyId = env.RAZORPAY_KEY_ID?.trim()
  const secret = env.RAZORPAY_KEY_SECRET?.trim()
  if (!keyId || !secret || secret === 'replace_me' || keyId === 'rzp_test_replace_me') return 'disabled'
  if (keyId.startsWith('rzp_test_')) return 'test'
  if (keyId.startsWith('rzp_live_')) return 'live'
  return 'disabled'
}

// Live checkout must be explicitly enabled. A test deployment must use a separate database.
export function getCheckoutMode(env: Environment): PaymentMode {
  const configured = configuredRazorpayMode(env)
  if (env.THIYA_STAGING_MODE === 'true') return configured === 'test' ? 'test' : 'disabled'
  return configured === 'live' && env.THIYA_ENABLE_LIVE_PAYMENTS === 'true' ? 'live' : 'disabled'
}

// Existing live payments may still be verified if new live checkout is disabled.
export function getVerificationMode(env: Environment): PaymentMode {
  const configured = configuredRazorpayMode(env)
  return env.THIYA_STAGING_MODE === 'true'
    ? configured === 'test' ? 'test' : 'disabled'
    : configured === 'live' ? 'live' : 'disabled'
}

// The proposed GST cost-allocation rule is for isolated staging only until CA review.
export function commissionTaxPreviewEnabled(env: Environment): boolean {
  return env.THIYA_STAGING_MODE === 'true' && env.THIYA_COMMISSION_TAX_PREVIEW === 'true'
}

export function calculateCommission(grossAmount: number, monthlyCommissionBeforeSale: number, previewTax: boolean) {
  const commissionAmount = Math.round(grossAmount * 0.05)
  const commissionTaxAmount = previewTax ? Math.round(commissionAmount * 0.18) : 0
  // The existing proposed rule puts the threshold-reaching sale on the platform side.
  const platformBorneCommissionTaxAmount =
    monthlyCommissionBeforeSale + commissionAmount >= 10_000_000 ? commissionTaxAmount : 0
  return {
    commissionAmount,
    commissionTaxAmount,
    platformBorneCommissionTaxAmount,
    sellerAmount: grossAmount - commissionAmount - commissionTaxAmount + platformBorneCommissionTaxAmount,
  }
}
