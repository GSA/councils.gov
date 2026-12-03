import { existsSync } from 'node:fs';
import path from 'node:path';
import { discoverCouncils, loadSite, readContent } from './site-data.js';

export function lastName(name) {
  const text = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const parts = text.split(/\s+/);
  return parts.length > 1 ? parts.at(-1) : text;
}

export function sortKey(person) {
  return typeof person?.name === 'string' && person.name.trim()
    ? lastName(person.name) : String(person?.agency ?? person?.department ?? '').trim();
}

export function sortPeople(items, customOrder = false) {
  const list = Array.isArray(items) ? items.filter((item) => item && typeof item === 'object') : [];
  if (customOrder) {
    if (!list.some((item) => item.order != null && item.order > 0)) return [...list];
    return [...list].sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  }
  return [...list].sort((a, b) => sortKey(a).localeCompare(sortKey(b), 'en-US', { sensitivity: 'base' }));
}

export function peoplePresentation(items, member = false) {
  return items.map((person) => {
    const title = member ? person.title ?? person.description ?? '' : person.title ?? person.description ?? person.bio ?? person.role ?? '';
    const agency = member ? person.agency ?? person.department ?? '' : person.agency ?? '';
    return {
      ...person,
      heading: person.name || agency,
      subtext: (person.name ? [title, agency] : [title]).filter(Boolean).join(', '),
      image: member ? inferMemberImage(person) : person.image,
    };
  });
}

const agencyImages = {
  'department of agriculture': 'department_of_agriculture_seal.png',
  'department of commerce': 'department_of_commerce_seal.png',
  'department of education': 'department_of_education_seal.png',
  'department of energy': 'department_of_energy_seal.png',
  'department of health and human services': 'department_of_health_and_human_services_seal.png',
  hhs: 'department_of_health_and_human_services_seal.png',
  'department of homeland security': 'department_of_homeland_security_seal.png',
  'department of housing and urban development': 'department_of_housing_and_urban_development_seal.png',
  hud: 'department_of_housing_and_urban_development_seal.png',
  'department of justice': 'department_of_justice_seal.png',
  'department of labor': 'department_of_labor_seal.png',
  'department of state': 'department_of_state_seal.png',
  'department of the air force': 'department_of_the_air_force_seal.png',
  'department of the army': 'department_of_the_army_seal.png',
  'department of the interior': 'department_of_the_interior_seal.png',
  'department of the navy': 'department_of_the_navy_seal.png',
  'department of the treasury': 'department_of_the_treasury_seal.png',
  'department of transportation': 'department_of_transportation_seal.png',
  'department of veterans affairs': 'department_of_veterans_affairs_seal.png',
  va: 'department_of_veterans_affairs_seal.png',
  'department of war': 'department_of_war_seal.png',
  'environmental protection agency': 'environmental_protection_agency_seal.png',
  epa: 'environmental_protection_agency_seal.png',
  'federal deposit insurance corporation': 'federal_deposit_insurance_corporation_seal.png',
  fdic: 'federal_deposit_insurance_corporation_seal.png',
  'federal reserve board': 'federal_reserve_system_seal.png',
  'federal reserve system': 'federal_reserve_system_seal.png',
  'federal reserve': 'federal_reserve_system_seal.png',
  'general services administration': 'general_services_administration_seal.png',
  gsa: 'general_services_administration_seal.png',
  'national archives and records administration': 'national_archives_and_records_administration_seal.png',
  'national aeronautics and space administration': 'national_aeronautics_and_space_administration_seal.png',
  nasa: 'national_aeronautics_and_space_administration_seal.png',
  'national science foundation': 'national_science_foundation_seal.png',
  nsf: 'national_science_foundation_seal.png',
  'nuclear regulatory commission': 'nuclear_regulatory_commission_seal.png',
  nrc: 'nuclear_regulatory_commission_seal.png',
  'office of the director of national intelligence': 'office_of_the_director_of_national_intelligence_seal.png',
  odni: 'office_of_the_director_of_national_intelligence_seal.png',
  'office of personnel management': 'office_of_personnel_management_seal.png',
  opm: 'office_of_personnel_management_seal.png',
  'small business administration': 'small_business_administration_seal.png',
  sba: 'small_business_administration_seal.png',
  'social security administration': 'social_security_administration_seal.svg',
  ssa: 'social_security_administration_seal.svg',
  'u.s. agency for international development': 'united_states_agency_for_international_development_seal.png',
  usaid: 'united_states_agency_for_international_development_seal.png',
  'appraisal subcommittee': 'appraisal_subcommittee_federal_financial_institutions_examination_council_seal.png',
  'consumer financial protection bureau': 'consumer_financial_protection_seal.jpg',
  'consumer financial protection': 'consumer_financial_protection_seal.jpg',
  'american battle monuments commission': 'american_battle_monuments_commission_seal.png',
  americorps: 'americorps_seal.png',
  'barry goldwater scholarship': 'barry_goldwater_scholarship_foundation_seal.png',
  'central intelligence agency': 'central_intelligence_agency_seal.svg',
  'commission on civil rights': 'commission_on_civil_rights_seal.png',
  usccr: 'commission_on_civil_rights_seal.png',
  'commission of fine arts': 'commission_of_fine_arts_seal.png',
  'commodity futures trading commission': 'commodity_futures_trading_commission_seal.png',
  cftc: 'commodity_futures_trading_commission_seal.png',
  'consumer product safety commission': 'consumer_product_safety_commission_seal.png',
  cpsc: 'consumer_product_safety_commission_seal.png',
  'court services and offender supervision agency': 'court_services_seal.png',
  csosa: 'court_services_seal.png',
  'development finance corporation': 'development_finance_corporation_seal.png',
  dfc: 'development_finance_corporation_seal.png',
  'equal employment opportunity commission': 'us_equal_employment_opportunity_seal.png',
  'u.s. equal employment opportunity commission': 'us_equal_employment_opportunity_seal.png',
  eeoc: 'us_equal_employment_opportunity_seal.png',
  'export-import bank of the united states': 'export_import_bank_of_the_united_states_seal.png',
  'export import bank': 'export_import_bank_of_the_united_states_seal.png',
  exim: 'export_import_bank_of_the_united_states_seal.png',
  'farm credit administration': 'farm_credit_administration_seal.png',
  fca: 'farm_credit_administration_seal.png',
  'federal communications commission': 'federal_communications_commission_seal.png',
  fcc: 'federal_communications_commission_seal.png',
  'federal energy regulatory commission': 'federal_energy_regulatory_commission_seal.png',
  ferc: 'federal_energy_regulatory_commission_seal.png',
  'federal housing finance agency': 'federal_housing_finance_agency_seal.png',
  fhfa: 'federal_housing_finance_agency_seal.png',
  'federal labor relations authority': 'federal_labor_relations_authority_seal.png',
  flra: 'federal_labor_relations_authority_seal.png',
  'federal maritime commission': 'federal_maritime_commission_seal.png',
  fmc: 'federal_maritime_commission_seal.png',
  'federal mine safety and health review commission': 'federal_mine_safety_and_health_review_commission_seal.png',
  fmshrc: 'federal_mine_safety_and_health_review_commission_seal.png',
  'federal retirement thrift investment board': 'federal_retirement_thrift_investment_board_seal.png',
  frtib: 'federal_retirement_thrift_investment_board_seal.png',
  'federal mediation and conciliation service': 'federal_mediation_and_conciliation_service_seal.jpg',
  fmcs: 'federal_mediation_and_conciliation_service_seal.jpg',
  'federal trade commission': 'federal_trade_commission_seal.png',
  ftc: 'federal_trade_commission_seal.png',
  'gulf coast ecosystem restoration council': 'gulf_coast_ecosystem_restoration_council_seal.png',
  'inter-american foundation': 'inter_american_foundation_seal.jpg',
  'international trade commission': 'international_trade_commission_seal.png',
  'u.s. international trade commission': 'international_trade_commission_seal.png',
  itc: 'international_trade_commission_seal.png',
  'merit systems protection board': 'merit_systems_protection_board_seal.png',
  mspb: 'merit_systems_protection_board_seal.png',
  'millennium challenge corporation': 'millennium_challenge_corporation_seal.png',
  mcc: 'millennium_challenge_corporation_seal.png',
  'morris k. udall foundation': 'morris_k_udall_foundation_seal.png',
  'udall foundation': 'morris_k_udall_foundation_seal.png',
  'national capital planning commission': 'national_capital_planning_commission_seal.jpg',
  ncpc: 'national_capital_planning_commission_seal.jpg',
  'national credit union administration': 'national_credit_union_administration_seal.png',
  ncua: 'national_credit_union_administration_seal.png',
  'national endowment for the arts': 'national_endowment_for_the_arts_seal.jpg',
  nea: 'national_endowment_for_the_arts_seal.jpg',
  'national endowment for the humanities': 'national_endowment_for_the_humanities_seal.jpg',
  neh: 'national_endowment_for_the_humanities_seal.jpg',
  'national gallery of art': 'national_gallery_of_art_seal.png',
  'national mediation board': 'national_mediation_board_seal.png',
  nmb: 'national_mediation_board_seal.png',
  'national transportation safety board': 'national_transportation_safety_board_seal.png',
  ntsb: 'national_transportation_safety_board_seal.png',
  'nuclear waste technical review board': 'nuclear_waste_technical_review_board_seal.png',
  nwtrb: 'nuclear_waste_technical_review_board_seal.png',
  'occupational safety and health review commission': 'occupational_safety_and_health_review_commission_seal.png',
  oshrc: 'occupational_safety_and_health_review_commission_seal.png',
  'office of government ethics': 'office_of_government_ethics_seal.png',
  oge: 'office_of_government_ethics_seal.png',
  'office of navajo and hopi indian relocation': 'office_of_navajo_and_hopi_relocation_seal.png',
  'office of special counsel': 'office_of_special_counsel_seal.png',
  osc: 'office_of_special_counsel_seal.png',
  'office of the comptroller of the currency': 'office_of_the_comptroller_of_the_currency_seal.png',
  occ: 'office_of_the_comptroller_of_the_currency_seal.png',
  'peace corps': 'peace_corps_seal.jpg',
  'postal regulatory commission': 'postal_regulatory_commission_seal.png',
  prc: 'postal_regulatory_commission_seal.png',
  'presidio trust': 'presidio_trust_seal.jpeg',
  'pension benefit guaranty corporation': 'pension_benefit_guaranty_corporation_seal.png',
  pbgc: 'pension_benefit_guaranty_corporation_seal.png',
  'public defender service of the district of columbia': 'public_defender_service_of_the_district_of_columbia_seal.png',
  pdsdc: 'public_defender_service_of_the_district_of_columbia_seal.png',
  'railroad retirement board': 'railroad_retirement_board_seal.png',
  rrb: 'railroad_retirement_board_seal.png',
  'securities and exchange commission': 'securities_and_exchange_commission_seal.png',
  'u.s. securities and exchange commission': 'securities_and_exchange_commission_seal.png',
  sec: 'securities_and_exchange_commission_seal.png',
  'surface transportation board': 'surface_transportation_board_seal.png',
  stb: 'surface_transportation_board_seal.png',
  'tennessee valley authority': 'tennessee_valley_authority_seal.png',
  tva: 'tennessee_valley_authority_seal.png',
  'u.s. agency for global media': 'u_s_agency_for_global_media_seal.jpg',
  'broadcasting board of governors': 'u_s_agency_for_global_media_seal.jpg',
  usagm: 'u_s_agency_for_global_media_seal.jpg',
  'u.s. trade and development agency': 'us_trade_and_development_agency_seal.png',
  ustda: 'us_trade_and_development_agency_seal.png',
  'united states abilityone commission': 'us_abilityone_commission_seal.png',
  abilityone: 'us_abilityone_commission_seal.png',
  'united states access board': 'us_access_board_seal.png',
  'access board': 'us_access_board_seal.png',
  'selective service system': 'selective_service_system_seal.png',
  sss: 'selective_service_system_seal.png',
  'smithsonian institution': 'smithsonian_institution_seal.png',
  smithsonian: 'smithsonian_institution_seal.jpeg',
  'treasury inspector general for tax administration': 'treasury_inspector_general_for_tax_administration.png',
};

export function inferMemberImage(member) {
  if (member.image) return member.image;
  const text = String(member.agency || member.title || member.name || '').toLowerCase();
  for (const [key, filename] of Object.entries(agencyImages).sort((a, b) => b[0].length - a[0].length)) {
    if (key.length <= 4 ? new RegExp(`\\b${key}\\b`, 'i').test(text) : text.includes(key)) return `/assets/img/members/${filename}`;
  }
  return null;
}

export function councilPages() {
  const site = loadSite();
  const values = (value) => Array.isArray(value) ? value : value ? [value] : [];
  return discoverCouncils().filter((council) => !council.isExternal).flatMap((council) => {
    const filename = `councils/${council.slug}/members-leaders.md`;
    const hasFile = existsSync(path.resolve('src/content', filename));
    const members = hasFile ? readContent(filename).data : {};
    const hasMembersLeaders = ['members', 'leaders', 'coChairs'].some((key) => values(members[key]).length > 0);
    const makePage = (frontmatter, currentPage) => {
      const authoredSlug = String(frontmatter.councilSlug ?? '').trim();
      const acronym = String(council.about.logoAlt || '').replace(/\s*Logo\s*$/i, '').trim() || authoredSlug.toUpperCase();
      const query = acronym ? `?council=${encodeURIComponent(acronym)}` : '';
      const hasNews = council.slug === 'icsp' || site.news.some((item) => values(item.councilAcronym).includes(acronym));
      const hasResources = council.slug === 'icsp' || site.resources.some((item) => values(item.councilAcronym).includes(acronym));
      return {
        permalink: currentPage === 'about' ? `/${council.slug}/` : `/${council.slug}/members-leaders/`,
        currentPage, title: `${frontmatter.title} - Councils.gov`, image: council.about.logoPath,
        councilName: frontmatter.councilName,
        heading: currentPage === 'about' ? `About ${authoredSlug ? authoredSlug.toUpperCase() : acronym || frontmatter.councilName}` : 'Leadership & Members',
        logoPath: council.about.logoPath, logoAlt: council.about.logoAlt || `${frontmatter.councilName} Logo`,
        logoClass: council.about.logoClass || 'council-hero__logo', logoAspect: council.about.logoAspect,
        body: currentPage === 'about' ? council.body : '',
        nav: [
          { href: `/${authoredSlug}/`, label: 'About', id: 'about' },
          ...(hasMembersLeaders ? [{ href: `/${authoredSlug}/members-leaders/`, label: 'Leadership & Members', id: 'members-leaders' }] : []),
          ...(hasNews ? [{ href: authoredSlug === 'icsp' ? 'https://statspolicy.gov/resources/' : `/news-events/${query}`, label: 'News & Events', id: 'news-events', external: authoredSlug === 'icsp' }] : []),
          ...(hasResources ? [{ href: `/resources/${query}`, label: 'Resources', id: 'resources' }] : []),
        ],
        intro: members.intro, membersIntro: members.membersIntro,
        leaders: peoplePresentation(sortPeople(members.leaders, members.useCustomOrderForLeaders === true)),
        coChairs: peoplePresentation(sortPeople(members.coChairs)),
        members: peoplePresentation(sortPeople(members.members, members.useCustomOrderForMembers === true), true),
      };
    };
    return [makePage(council.about, 'about'), ...(hasFile ? [makePage(members, 'members-leaders')] : [])];
  });
}
