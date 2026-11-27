// SAMPLE DATA for demo and testing only.
// - OEM numbers are realistic-looking examples. Check them against a real parts catalogue before real selling.
// - Prices are sample prices in RWF.
// - Kinyarwanda part names should be reviewed by a native speaker / mechanic before the defense.

// Each vehicle = one "generation" (year range). key is only used inside this seed file.
const vehicles = [
  { key: 'corolla-1', make: 'Toyota', model: 'Corolla', yearFrom: 2002, yearTo: 2008, type: 'car' },
  { key: 'corolla-2', make: 'Toyota', model: 'Corolla', yearFrom: 2009, yearTo: 2013, type: 'car' },
  { key: 'corolla-3', make: 'Toyota', model: 'Corolla', yearFrom: 2014, yearTo: 2019, type: 'car' },
  { key: 'vitz-1', make: 'Toyota', model: 'Vitz', yearFrom: 2005, yearTo: 2010, type: 'car' },
  { key: 'vitz-2', make: 'Toyota', model: 'Vitz', yearFrom: 2011, yearTo: 2019, type: 'car' },
  { key: 'fit-1', make: 'Honda', model: 'Fit', yearFrom: 2002, yearTo: 2008, type: 'car' },
  { key: 'fit-2', make: 'Honda', model: 'Fit', yearFrom: 2009, yearTo: 2013, type: 'car' },
  { key: 'fit-3', make: 'Honda', model: 'Fit', yearFrom: 2014, yearTo: 2020, type: 'car' },
  { key: 'note-1', make: 'Nissan', model: 'Note', yearFrom: 2005, yearTo: 2012, type: 'car' },
  { key: 'note-2', make: 'Nissan', model: 'Note', yearFrom: 2013, yearTo: 2020, type: 'car' },
  { key: 'swift-1', make: 'Suzuki', model: 'Swift', yearFrom: 2005, yearTo: 2010, type: 'car' },
  { key: 'swift-2', make: 'Suzuki', model: 'Swift', yearFrom: 2011, yearTo: 2017, type: 'car' },
  { key: 'boxer', make: 'Bajaj', model: 'Boxer', yearFrom: 2010, yearTo: 2024, type: 'motorcycle' },
  { key: 'tvs', make: 'TVS', model: 'HLX 125', yearFrom: 2012, yearTo: 2024, type: 'motorcycle' },
  { key: 'ace', make: 'Honda', model: 'ACE', yearFrom: 2015, yearTo: 2024, type: 'motorcycle' },
];

// One demo seller per shop (examiners can log in with them: password = SEED_SELLER_PASSWORD).
const sellers = [
  { shop: 'Nyabugogo', name: 'Nyabugogo Spares', email: 'seller.nyabugogo@autoparts.rw', shopName: 'Nyabugogo Auto Spares' },
  { shop: 'Remera', name: 'Remera Motors', email: 'seller.remera@autoparts.rw', shopName: 'Remera Motors Parts' },
  { shop: 'Kicukiro', name: 'Kicukiro Parts', email: 'seller.kicukiro@autoparts.rw', shopName: 'Kicukiro Parts Centre' },
];

// compat: 'corolla' = ALL Corolla generations, 'corolla-2' = only that generation.
const p = (category, shop, price, stock, oem, nameEn, nameRw, descEn, descRw, compat) => ({
  category, shop, price, stock, oemNumber: oem,
  name: { en: nameEn, rw: nameRw },
  description: { en: descEn, rw: descRw },
  compat,
});

const parts = [
  // ---------- ENGINE ----------
  p('Engine', 'Nyabugogo', 12000, 40, '90919-01253', 'Spark plug set (4 pieces)', 'Bujiyi z\'imodoka (4)',
    'Gives easy starting and smooth engine running.', 'Zifasha gutangiza imodoka no gutuma moteri ikora neza.', ['corolla', 'vitz']),
  p('Engine', 'Remera', 65000, 12, '13568-09130', 'Timing belt kit', 'Umukandara wa moteri (timing belt) n\'ibikoresho',
    'Belt, tensioner and pulley for the engine timing.', 'Umukandara, tansiyoneri na pulie bya moteri.', ['vitz', 'corolla-1', 'corolla-2']),
  p('Engine', 'Kicukiro', 38000, 9, '19200-RB0-003', 'Water pump', 'Pompo y\'amazi ya moteri',
    'Moves coolant through the engine to stop overheating.', 'Itembereza amazi akonjesha moteri ngo itirenza.', ['fit']),
  p('Engine', 'Nyabugogo', 42000, 6, '11210-1HC0A', 'Engine mount (right)', 'Igikoresho gifata moteri (iburyo)',
    'Holds the engine and reduces vibration.', 'Gifata moteri kandi kigabanya kuzenguruka.', ['note']),
  p('Engine', 'Kicukiro', 15000, 25, 'BXR-1130-PK', 'Piston kit, standard size (motorcycle)', 'Piston n\'impeta zayo (moto)',
    'Piston with rings for Bajaj Boxer.', 'Piston n\'impeta zayo za Bajaj Boxer.', ['boxer']),

  // ---------- BRAKES ----------
  p('Brakes', 'Nyabugogo', 28000, 30, '04465-12592', 'Front brake pad set', 'Amapadi ya feri y\'imbere',
    'Front brake pads for Toyota Corolla and Vitz.', 'Amapadi ya feri y\'imbere ya Toyota Corolla na Vitz.', ['corolla', 'vitz']),
  p('Brakes', 'Remera', 30000, 22, '45022-TF0-E00', 'Front brake pad set', 'Amapadi ya feri y\'imbere',
    'Front brake pads for Honda Fit.', 'Amapadi ya feri y\'imbere ya Honda Fit.', ['fit']),
  p('Brakes', 'Kicukiro', 22000, 14, '53200-63J00', 'Rear brake shoe set', 'Amasabo ya feri y\'inyuma',
    'Rear drum brake shoes for Suzuki Swift.', 'Amasabo ya feri y\'inyuma ya Suzuki Swift.', ['swift']),
  p('Brakes', 'Remera', 48000, 8, '43512-12550', 'Front brake disc (one)', 'Disiki ya feri y\'imbere (imwe)',
    'Ventilated front disc for Corolla 2009 and newer.', 'Disiki y\'imbere ya Corolla guhera 2009.', ['corolla-2', 'corolla-3']),
  p('Brakes', 'Nyabugogo', 3500, 100, 'MC-BS-125', 'Brake shoe set (motorcycle)', 'Amasabo ya feri ya moto',
    'Drum brake shoes for common moto-taxi models.', 'Amasabo ya feri ya moto zikunze gukoreshwa nka taxi-moto.', ['boxer', 'tvs', 'ace']),

  // ---------- SUSPENSION ----------
  p('Suspension', 'Nyabugogo', 55000, 10, '48510-12A40', 'Front shock absorber (one)', 'Amortiseri y\'imbere (imwe)',
    'Smooth ride on rough Rwandan roads.', 'Ituma imodoka igenda neza mu mihanda mibi.', ['corolla']),
  p('Suspension', 'Remera', 52000, 7, '48510-52A90', 'Front shock absorber (one)', 'Amortiseri y\'imbere (imwe)',
    'Front shock absorber for Toyota Vitz.', 'Amortiseri y\'imbere ya Toyota Vitz.', ['vitz']),
  p('Suspension', 'Kicukiro', 60000, 5, '51360-TF0-J01', 'Lower control arm (left)', 'Ukuboko kwa suspansiyo (ibumoso)',
    'Lower arm with bush for Honda Fit 2009 and newer.', 'Ukuboko kwo hasi cya Honda Fit guhera 2009.', ['fit-2', 'fit-3']),
  p('Suspension', 'Remera', 9500, 35, '54618-1HA0A', 'Stabilizer link', 'Akuma gahuza sitabilizateri',
    'Stops body roll and clunking noise.', 'Kagabanya kunyeganyega no kuvuga mu gihe cy\'ikorosi.', ['note', 'swift']),
  p('Suspension', 'Kicukiro', 28000, 18, 'MC-RS-PAIR', 'Rear shock absorber pair (motorcycle)', 'Amortiseri y\'inyuma ya moto (ebyiri)',
    'Pair of rear shocks for Boxer, HLX and ACE.', 'Amortiseri ebyiri z\'inyuma za Boxer, HLX na ACE.', ['boxer', 'tvs', 'ace']),

  // ---------- ELECTRICAL ----------
  p('Electrical', 'Nyabugogo', 95000, 15, 'NS60-45AH', 'Car battery 12V 45Ah', 'Batiri y\'imodoka 12V 45Ah',
    'Maintenance-free battery for small cars.', 'Batiri itarasaba kuyibungabunga, y\'imodoka ntoya.', ['vitz', 'fit', 'note', 'swift']),
  p('Electrical', 'Remera', 150000, 4, '27060-0D190', 'Alternator', 'Alternateri (itanga umuriro)',
    'Charges the battery while the engine runs.', 'Yuzuza batiri iyo moteri irimo gukora.', ['corolla-1', 'corolla-2']),
  p('Electrical', 'Kicukiro', 130000, 0, '31200-RB0-004', 'Starter motor', 'Moteri itangiza imodoka (starter)',
    'Starts the engine. Currently out of stock.', 'Itangiza moteri. Ubu nta bihari.', ['fit']),
  p('Electrical', 'Nyabugogo', 35000, 11, '22448-1HC0A', 'Ignition coil', 'Koyili y\'umuriro (ignition coil)',
    'Makes the spark for the spark plug.', 'Ikora umuriro ujya kuri bujiyi.', ['note']),
  p('Electrical', 'Remera', 15000, 20, 'CDI-BXR-150', 'CDI unit (motorcycle)', 'CDI y\'umuriro wa moto',
    'Ignition control unit for Boxer and HLX.', 'Igikoresho kigenzura umuriro wa Boxer na HLX.', ['boxer', 'tvs']),

  // ---------- FILTERS ----------
  p('Filters', 'Nyabugogo', 4500, 80, '90915-YZZE1', 'Oil filter', 'Akayunguruzo k\'amavuta ya moteri',
    'Cleans engine oil. Change at every oil change.', 'Kayungurura amavuta ya moteri. Gahindurwa igihe cyose uhinduje amavuta.', ['corolla', 'vitz']),
  p('Filters', 'Remera', 5000, 60, '15400-PLM-A02', 'Oil filter', 'Akayunguruzo k\'amavuta ya moteri',
    'Oil filter for Honda Fit.', 'Akayunguruzo k\'amavuta ka Honda Fit.', ['fit']),
  p('Filters', 'Kicukiro', 8500, 25, '16546-ED000', 'Air filter', 'Akayunguruzo k\'umwuka',
    'Keeps dust out of the engine.', 'Kabuza umukungugu kwinjira muri moteri.', ['note']),
  p('Filters', 'Nyabugogo', 11000, 16, '15410-80G00', 'Fuel filter', 'Akayunguruzo ka lisansi',
    'Removes dirt from the fuel.', 'Kakura umwanda muri lisansi.', ['swift']),
  p('Filters', 'Remera', 9000, 28, '87139-02090', 'Cabin air filter', 'Akayunguruzo k\'umwuka wo mu modoka',
    'Cleans the air inside the car.', 'Kayungurura umwuka winjira mu modoka.', ['corolla-2', 'corolla-3', 'vitz-2', 'fit-2', 'fit-3']),

  // ---------- BODY ----------
  p('Body', 'Kicukiro', 70000, 6, '81150-52B60', 'Headlight (left)', 'Itara ry\'imbere (ibumoso)',
    'Left headlight assembly for Vitz 2011 and newer.', 'Itara ry\'imbere ry\'ibumoso rya Vitz guhera 2011.', ['vitz-2']),
  p('Body', 'Nyabugogo', 45000, 9, '87910-12B70', 'Side mirror (right)', 'Indorerwamo yo ku ruhande (iburyo)',
    'Right side mirror for Corolla 2009-2013.', 'Indorerwamo y\'iburyo ya Corolla 2009-2013.', ['corolla-2']),
  p('Body', 'Remera', 85000, 3, '71711-72M00', 'Front bumper', 'Pare-chocs y\'imbere (bumper)',
    'Front bumper cover for Suzuki Swift 2011 and newer.', 'Pare-chocs y\'imbere ya Suzuki Swift guhera 2011.', ['swift-2']),
  p('Body', 'Kicukiro', 12000, 14, '80607-1HA0A', 'Front door handle', 'Ikiganza cy\'umuryango w\'imbere',
    'Outer front door handle for Nissan Note.', 'Ikiganza cyo hanze cy\'umuryango w\'imbere wa Nissan Note.', ['note']),
  p('Body', 'Nyabugogo', 22000, 12, 'HL-ACE-125', 'Headlamp assembly (motorcycle)', 'Itara ry\'imbere rya moto',
    'Complete headlamp for Honda ACE and Bajaj Boxer.', 'Itara ry\'imbere rya Honda ACE na Bajaj Boxer.', ['ace', 'boxer']),
];

// Categories are managed by the admin later; these are the starting ones.
const categories = [
  { key: 'Engine', name: { en: 'Engine', rw: 'Moteri' } },
  { key: 'Brakes', name: { en: 'Brakes', rw: 'Feri' } },
  { key: 'Suspension', name: { en: 'Suspension', rw: 'Amortiseri' } },
  { key: 'Electrical', name: { en: 'Electrical', rw: 'Amashanyarazi' } },
  { key: 'Filters', name: { en: 'Filters', rw: 'Utuyunguruzo' } },
  { key: 'Body', name: { en: 'Body', rw: 'Umubiri w\'imodoka' } },
];

module.exports = { vehicles, sellers, parts, categories };
