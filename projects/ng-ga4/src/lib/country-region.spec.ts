import { regionFromCountry } from './country-region';
import { countryFromTimeZone } from './tz-country';

describe('regionFromCountry', () => {
    it('maps countries to UN M49 continent and subcontinent codes', () => {
        expect(regionFromCountry('US')).toStrictEqual({ continent_id: '019', subcontinent_id: '021' });
        expect(regionFromCountry('DE')).toStrictEqual({ continent_id: '150', subcontinent_id: '155' });
        expect(regionFromCountry('GB')).toStrictEqual({ continent_id: '150', subcontinent_id: '154' });
        expect(regionFromCountry('IT')).toStrictEqual({ continent_id: '150', subcontinent_id: '039' });
        expect(regionFromCountry('UA')).toStrictEqual({ continent_id: '150', subcontinent_id: '151' });
        expect(regionFromCountry('IN')).toStrictEqual({ continent_id: '142', subcontinent_id: '034' });
        expect(regionFromCountry('JP')).toStrictEqual({ continent_id: '142', subcontinent_id: '030' });
        expect(regionFromCountry('AU')).toStrictEqual({ continent_id: '009', subcontinent_id: '053' });
        expect(regionFromCountry('EG')).toStrictEqual({ continent_id: '002', subcontinent_id: '015' });
    });

    it('uses intermediate regions inside Sub-Saharan Africa and Latin America', () => {
        expect(regionFromCountry('NG')).toStrictEqual({ continent_id: '002', subcontinent_id: '011' });
        expect(regionFromCountry('KE')).toStrictEqual({ continent_id: '002', subcontinent_id: '014' });
        expect(regionFromCountry('CD')).toStrictEqual({ continent_id: '002', subcontinent_id: '017' });
        expect(regionFromCountry('ZA')).toStrictEqual({ continent_id: '002', subcontinent_id: '018' });
        expect(regionFromCountry('BR')).toStrictEqual({ continent_id: '019', subcontinent_id: '005' });
        expect(regionFromCountry('MX')).toStrictEqual({ continent_id: '019', subcontinent_id: '013' });
        expect(regionFromCountry('JM')).toStrictEqual({ continent_id: '019', subcontinent_id: '029' });
    });

    it('keeps the Channel Islands in Northern Europe and places Taiwan in Eastern Asia', () => {
        expect(regionFromCountry('JE')).toStrictEqual({ continent_id: '150', subcontinent_id: '154' });
        expect(regionFromCountry('GG')).toStrictEqual({ continent_id: '150', subcontinent_id: '154' });
        expect(regionFromCountry('TW')).toStrictEqual({ continent_id: '142', subcontinent_id: '030' });
    });

    it('gives every country the time zone lookup can produce, except Antarctica, three-digit M49 codes', () => {
        const zones: string[] = (Intl as any).supportedValuesOf?.('timeZone') ?? [];
        expect(zones.length).toBeGreaterThan(0);
        const bad = zones
            .map(zone => countryFromTimeZone(zone))
            .filter((country): country is string => !!country && country !== 'AQ')
            .filter(country => {
                const region = regionFromCountry(country);
                return !region || !/^\d{3}$/.test(region.continent_id) || !/^\d{3}$/.test(region.subcontinent_id);
            });
        expect(bad).toStrictEqual([]);
    });

    it('returns region objects that cannot be mutated', () => {
        expect(Object.isFrozen(regionFromCountry('FR'))).toBe(true);
    });

    it('returns undefined for Antarctica, unknown codes and inherited keys', () => {
        expect(regionFromCountry('AQ')).toBeUndefined();
        expect(regionFromCountry('ZZ')).toBeUndefined();
        expect(regionFromCountry('us')).toBeUndefined();
        expect(regionFromCountry('constructor')).toBeUndefined();
    });

    it('returns undefined for empty, null or undefined input', () => {
        expect(regionFromCountry('')).toBeUndefined();
        expect(regionFromCountry(null)).toBeUndefined();
        expect(regionFromCountry(undefined)).toBeUndefined();
    });
});
