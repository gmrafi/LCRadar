-- migrations/20261226180100_seed_demo_deal_rooms.sql
-- Permanently valid demo Banker Deal Rooms with byte-exact SHA-256 Proof Seals.

insert into public.lc_simulations (
  id, importer_session_id, corridor_code, lc_reference, currency_code,
  lc_face_amount_minor, tolerance_bps, tenor_days,
  fx_shock_bps, freight_shock_bps, rate_shock_bps,
  post_shock_dscr_bps, breakeven_fx_scaled, covenant_status,
  recommended_tenor_ext_days, recommended_price_pass_bps,
  private_gross_margin_bps, private_cash_reserve_minor,
  private_supplier_unit_cost_minor, private_internal_notes,
  canonical_inputs_json, canonical_ledger_json, ledger_sha256_hash,
  fx_rate_source, auto_escalate_on_breach
) values (
  '00000000-0000-4000-8000-000000000001', 'demo-seed-owner', 'BD', 'LCBD2027-88412', 'BDT',
  12000000, 1000, 90,
  1200, 3000, 150,
  -12000, 1347231, 'BREACH',
  30, 600,
  2140, 685000000,
  49200, 'CONFIDENTIAL: Do not disclose 21.4% buyer margin or full treasury balance during UPAS rollover negotiations.',
  '{"countryCode":"BD","presetId":"dhaka-textile-120k","lcReference":"LCBD2027-88412","shock":{"fxDepreciationBps":1200,"freightSurgeBps":3000,"localRateShiftBps":150,"lcTenorDays":90,"toleranceBps":1000,"lcReference":"LCBD2027-88412"},"levers":{"pricePassThroughBps":600,"cashBufferInjectionLocalMinor":"150000000","tenorExtensionDays":30},"fxRateSource":"BASELINE_BENCHMARK"}'::jsonb, '[{"step":1,"label":"Effective FX Rate","formula":"baseFx * (10000 + fxDepBps) / 10000","rawValue":"1344000 (134.4000 BDT/USD)","unit":"scaled x10000"},{"step":2,"label":"CIF Value (USD)","formula":"fobUsd + shockedFreightUsd + insuranceUsd","rawValue":"13467000 ($134670.00)","unit":"USD cents"},{"step":3,"label":"CIF Value (Local)","formula":"cifUsdCents * effectiveFxScaled / 10000","rawValue":"1809964800 (৳18099648.00)","unit":"BDT minor"},{"step":4,"label":"Customs Duty + VAT","formula":"cifLocal * customsDutyBps / 10000","rawValue":"452491200 (৳4524912.00)","unit":"BDT minor"},{"step":5,"label":"LC Financing Cost","formula":"cifLocal * 1500 * 90 / (10000 * 365)","rawValue":"66943904 (৳669439.04)","unit":"BDT minor"},{"step":6,"label":"Total Landed Cost","formula":"cifLocal + customsDuty + lcFinancing + portHandling","rawValue":"2374399904 (৳23743999.04)","unit":"BDT minor"},{"step":7,"label":"Post-Shock DSCR","formula":"(revenue - landedCost - fixedOpex) * 100 / debtServiceDue","rawValue":"-120 (-1.20x -> BREACH)","unit":"ratio x100"},{"step":8,"label":"Breakeven FX Rate","formula":"(revenue - portHandling) / (cifUsd * (1 + duty + rate*days/365))","rawValue":"1347231 (134.7231 BDT/USD)","unit":"scaled x10000"}]'::jsonb, 'bf51b08162b704423db2878969b1a8cd62dafecf407294d172b5c0886284cfb9',
  'BASELINE_BENCHMARK', true
) on conflict (id) do nothing;
insert into public.banker_deal_rooms (
  id, simulation_id, importer_session_id, share_token, bank_label, expires_at, is_demo
) values (
  '00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', 'demo-seed-owner', 'demo-dhaka-textile-upas', 'Eastern Commercial Bank - Trade Credit Desk', now() + interval '365 days', true
) on conflict (share_token) do nothing;

insert into public.lc_simulations (
  id, importer_session_id, corridor_code, lc_reference, currency_code,
  lc_face_amount_minor, tolerance_bps, tenor_days,
  fx_shock_bps, freight_shock_bps, rate_shock_bps,
  post_shock_dscr_bps, breakeven_fx_scaled, covenant_status,
  recommended_tenor_ext_days, recommended_price_pass_bps,
  private_gross_margin_bps, private_cash_reserve_minor,
  private_supplier_unit_cost_minor, private_internal_notes,
  canonical_inputs_json, canonical_ledger_json, ledger_sha256_hash,
  fx_rate_source, auto_escalate_on_breach
) values (
  '00000000-0000-4000-8000-000000000002', 'demo-seed-owner', 'IN', 'LCIN2027-41902', 'INR',
  18000000, 500, 120,
  1500, 4500, 250,
  -9500, 991398, 'BREACH',
  60, 400,
  1680, 520000000,
  184000, 'CONFIDENTIAL: Escalated automatically by RLS policy when Post-Shock DSCR crossed below 1.00x threshold.',
  '{"countryCode":"IN","presetId":"mumbai-api-180k","lcReference":"LCIN2027-41902","shock":{"fxDepreciationBps":1500,"freightSurgeBps":4500,"localRateShiftBps":250,"lcTenorDays":120,"toleranceBps":500,"lcReference":"LCIN2027-41902"},"levers":{"pricePassThroughBps":400,"cashBufferInjectionLocalMinor":"0","tenorExtensionDays":60},"fxRateSource":"ECB_FRANKFURTER"}'::jsonb, '[{"step":1,"label":"Effective FX Rate","formula":"baseFx * (10000 + fxDepBps) / 10000","rawValue":"971750 (97.1750 INR/USD)","unit":"scaled x10000"},{"step":2,"label":"CIF Value (USD)","formula":"fobUsd + shockedFreightUsd + insuranceUsd","rawValue":"19587750 ($195877.50)","unit":"USD cents"},{"step":3,"label":"CIF Value (Local)","formula":"cifUsdCents * effectiveFxScaled / 10000","rawValue":"1903439606 (₹19034396.06)","unit":"INR minor"},{"step":4,"label":"Customs Duty + VAT","formula":"cifLocal * customsDutyBps / 10000","rawValue":"342619129 (₹3426191.29)","unit":"INR minor"},{"step":5,"label":"LC Financing Cost","formula":"cifLocal * 1230 * 120 / (10000 * 365)","rawValue":"76971969 (₹769719.69)","unit":"INR minor"},{"step":6,"label":"Total Landed Cost","formula":"cifLocal + customsDuty + lcFinancing + portHandling","rawValue":"2373030704 (₹23730307.04)","unit":"INR minor"},{"step":7,"label":"Post-Shock DSCR","formula":"(revenue - landedCost - fixedOpex) * 100 / debtServiceDue","rawValue":"-95 (-0.95x -> BREACH)","unit":"ratio x100"},{"step":8,"label":"Breakeven FX Rate","formula":"(revenue - portHandling) / (cifUsd * (1 + duty + rate*days/365))","rawValue":"991398 (99.1398 INR/USD)","unit":"scaled x10000"}]'::jsonb, 'f567ab12da6dca55e92da9830e388d4ac598d3cd02644dfcb5e34f26c0db76e9',
  'ECB_FRANKFURTER', true
) on conflict (id) do nothing;
insert into public.banker_deal_rooms (
  id, simulation_id, importer_session_id, share_token, bank_label, expires_at, is_demo
) values (
  '00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000002', 'demo-seed-owner', 'demo-mumbai-api-breach', 'West Coast Industrial Bank - Credit Risk Committee', now() + interval '365 days', true
) on conflict (share_token) do nothing;

