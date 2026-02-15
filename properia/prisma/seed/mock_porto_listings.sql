TRUNCATE TABLE "Listing" CASCADE;
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_001', 'Estúdio T1 em Vitória', 'Porto • Vitória', 'Avenida da Boavista, 45, Porto', 559375, '1 quartos • 1 wc • 67 m2', 'Imóvel T1 em Porto • Vitória.', 'listing_type: estúdio
typology: T1
location: porto • vitória
neighborhood_profile: urbana com mobilidade
audience_intents: solteiro
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, walkable para tarefas diárias
amenities_home: open space
amenities_building: elevador
condition: moderno', 1, 1, 67, 2007, 5, 93, 709, 'D', ARRAY[]::text[], ARRAY['open space','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.147542, -8.629357, 'ACTIVE', 'Venda', 'Estúdio', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_001', 1, 0.41, 0.18, 0.82, 0.74, 0.57, 0.2, 0.41, 0.8, 0.84, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_001', 1, 477, 514, 225, 481, 550, 1057, 151, 1254, 304, 1985, 2, 20, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_002', 'Apartamento T4 em Antas', 'Porto • Antas', 'Rua do Passeio Alegre, 181, Porto', 562042, '4 quartos • 2 wc • 143 m2', 'Imóvel T4 em Porto • Antas.', 'listing_type: apartamento
typology: T4
location: porto • antas
neighborhood_profile: urbana com mobilidade
audience_intents: família
lifestyle: equilibrado
mobility: perto de metro, perto de autocarro
amenities_home: varanda, cozinha equipada
amenities_building: elevador
condition: renovado', 4, 2, 143, 2017, 7, 57, 233, 'C', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.173957, -8.627655, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_002', 1, 0.81, 0.08, 0.77, 0.52, 0.55, 0.47, 0.4, 0.85, 0.61, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_002', 1, 429, 489, 804, 632, 332, 661, 127, 723, 438, 1634, 2, 6, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_003', 'Apartamento T4 em Boavista', 'Porto • Boavista', 'Rua do Campo Alegre, 61, Porto', 535922, '4 quartos • 2 wc • 146 m2', 'Imóvel T4 em Porto • Boavista.', 'listing_type: apartamento
typology: T4
location: porto • boavista
neighborhood_profile: urbana com mobilidade
audience_intents: família
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas
amenities_home: varanda, cozinha equipada, ar condicionado
amenities_building: garagem
condition: precisa de obras', 4, 2, 146, 2004, 1, 116, 353, 'A', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.181961, -8.610293, 'ACTIVE', 'Venda', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_003', 1, 0.16, 0.82, 0.07, 0.77, 0.83, 0.26, 0.22, 0.62, 0.77, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_003', 1, 437, 603, 865, 758, 729, 1051, 309, 1103, 484, 613, 0, 17, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_004', 'Apartamento T4 em Nicolau', 'Porto • Nicolau', 'Rua da Boavista, 98, Porto', 401433, '4 quartos • 2 wc • 142 m2', 'Imóvel T4 em Porto • Nicolau.', 'listing_type: apartamento
typology: T4
location: porto • nicolau
neighborhood_profile: urbana com mobilidade
audience_intents: família
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: elevador, estacionamento
condition: moderno', 4, 2, 142, 1996, 4, 66, 401, 'A', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.166637, -8.607078, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_004', 1, 0.33, 0.16, 0.84, 0.83, 0.52, 0.68, 0.52, 0.69, 0.67, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_004', 1, 366, 748, 484, 359, 520, 1289, 132, 594, 589, 798, 1, 19, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_005', 'Apartamento T0 em Pasteleira', 'Porto • Pasteleira', 'Rua do Passeio Alegre, 56, Porto', 441080, '0 quartos • 1 wc • 49 m2', 'Imóvel T0 em Porto • Pasteleira.', 'listing_type: apartamento
typology: T0
location: porto • pasteleira
neighborhood_profile: urbana com mobilidade
audience_intents: estudante
lifestyle: equilibrado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: ar condicionado
amenities_building: elevador, garagem, estacionamento
condition: precisa de obras', 0, 1, 49, 2014, 5, 109, 745, 'B+', ARRAY[]::text[], ARRAY['ar condicionado','elevador','garagem','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.164377, -8.631614, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_005', 1, 0.12, 0.84, 0.16, 0.71, 0.69, 0.49, 0.68, 0.54, 0.59, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_005', 1, 326, 1018, 470, 244, 1047, 1540, 354, 627, 587, 761, 2, 10, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_006', 'Loft T0 em Carvalhido', 'Porto • Carvalhido', 'Rua de Miguel Bombarda, 88, Porto', 167726, '0 quartos • 1 wc • 48 m2', 'Imóvel T0 em Porto • Carvalhido.', 'listing_type: loft
typology: T0
location: porto • carvalhido
neighborhood_profile: urbana com mobilidade
audience_intents: solteiro, pet-friendly
lifestyle: mais animado
mobility: perto de metro, perto de autocarro
amenities_home: ar condicionado
amenities_building: elevador, estacionamento
condition: precisa de obras', 0, 1, 48, 2011, 5, 31, 716, 'B+', ARRAY[]::text[], ARRAY['ar condicionado','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.15257, -8.650348, 'ACTIVE', 'Venda', 'Loft', true, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_006', 1, 0.16, 0.82, 0.14, 0.84, 0.77, 0.38, 0.42, 0.62, 0.78, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_006', 1, 574, 1043, 833, 570, 891, 993, 440, 571, 246, 1954, 0, 18, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_007', 'Duplex T3 em Pasteleira', 'Porto • Pasteleira', 'Rua de Cândido, 122, Porto', 592398, '3 quartos • 1 wc • 125 m2', 'Imóvel T3 em Porto • Pasteleira.', 'listing_type: duplex
typology: T3
location: porto • pasteleira
neighborhood_profile: urbana com mobilidade
audience_intents: família com crianças
lifestyle: equilibrado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: estacionamento
condition: precisa de obras', 3, 1, 125, 1996, 0, 81, 454, 'D', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.157035, -8.58276, 'ACTIVE', 'Venda', 'Duplex', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_007', 1, 0.13, 0.73, 0.1, 0.85, 0.45, 0.66, 0.56, 0.82, 0.59, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_007', 1, 298, 481, 438, 303, 689, 1169, 312, 1150, 573, 933, 1, 11, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_008', 'Moradia T2 em Aldoar', 'Porto • Aldoar', 'Rua de Miguel Bombarda, 179, Porto', 276226, '2 quartos • 1 wc • 104 m2', 'Imóvel T2 em Porto • Aldoar.', 'listing_type: moradia
typology: T2
location: porto • aldoar
neighborhood_profile: urbana com mobilidade
audience_intents: casal, pet-friendly
lifestyle: equilibrado
mobility: perto de metro, perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, ar condicionado
amenities_building: estacionamento
condition: precisa de obras', 2, 1, 104, 1993, 1, 59, 295, 'A', ARRAY[]::text[], ARRAY['varanda','ar condicionado','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.144059, -8.640811, 'ACTIVE', 'Arrendamento', 'Moradia', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_008', 1, 0.06, 0.87, 0.09, 0.52, 0.76, 0.55, 0.68, 0.58, 0.55, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_008', 1, 257, 1086, 473, 899, 963, 746, 391, 1150, 375, 1693, 2, 9, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_009', 'Apartamento T2 em Carvalhido', 'Porto • Carvalhido', 'Rua de Serpa Pinto, 189, Porto', 583711, '2 quartos • 1 wc • 104 m2', 'Imóvel T2 em Porto • Carvalhido.', 'listing_type: apartamento
typology: T2
location: porto • carvalhido
neighborhood_profile: urbana com mobilidade
audience_intents: home office parcial
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda
amenities_building: elevador, arrumos
condition: precisa de obras', 2, 1, 104, 2008, 7, 60, 335, 'D', ARRAY[]::text[], ARRAY['varanda','elevador','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.160125, -8.63822, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_009', 1, 0.18, 0.83, 0.14, 0.41, 0.74, 0.69, 0.55, 0.81, 0.57, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_009', 1, 233, 873, 588, 476, 955, 1740, 192, 1201, 532, 714, 0, 19, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_010', 'Loft T3 em Massarelos', 'Porto • Massarelos', 'Rua do Passeio Alegre, 181, Porto', 775788, '3 quartos • 1 wc • 112 m2', 'Imóvel T3 em Porto • Massarelos.', 'listing_type: loft
typology: T3
location: porto • massarelos
neighborhood_profile: urbana com mobilidade
audience_intents: família com crianças
lifestyle: equilibrado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, open space
amenities_building: elevador
condition: renovado', 3, 1, 112, 2020, 5, 81, 202, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','open space','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.14523, -8.647134, 'ACTIVE', 'Arrendamento', 'Loft', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_010', 1, 0.9, 0.13, 0.65, 0.84, 0.7, 0.53, 0.45, 0.58, 0.64, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_010', 1, 166, 723, 610, 474, 367, 1032, 370, 1397, 522, 1035, 2, 13, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_011', 'Apartamento T3 em Boavista', 'Porto • Boavista', 'Rua do Campo Alegre, 191, Porto', 263139, '3 quartos • 1 wc • 119 m2', 'Imóvel T3 em Porto • Boavista.', 'listing_type: apartamento
typology: T3
location: porto • boavista
neighborhood_profile: urbana com mobilidade
audience_intents: home office completo
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, open space
amenities_building: elevador, garagem
condition: precisa de obras', 3, 1, 119, 2018, 7, 33, 432, 'C', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','open space','elevador','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.147919, -8.615933, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_011', 1, 0.09, 0.89, 0.16, 0.59, 0.62, 0.48, 0.47, 0.56, 0.58, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_011', 1, 352, 1058, 669, 346, 571, 885, 206, 1262, 774, 1703, 1, 17, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_012', 'Duplex T5 em Nicolau', 'Porto • Nicolau', 'Rua de Cândido, 231, Porto', 279493, '5 quartos • 2 wc • 168 m2', 'Imóvel T5 em Porto • Nicolau.', 'listing_type: duplex
typology: T5
location: porto • nicolau
neighborhood_profile: urbana com mobilidade
audience_intents: família com crianças
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas
amenities_home: varanda, cozinha equipada, ar condicionado
amenities_building: elevador
condition: precisa de obras', 5, 2, 168, 1990, 4, 88, 187, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.14743, -8.616914, 'ACTIVE', 'Venda', 'Duplex', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_012', 1, 0.18, 0.78, 0.11, 0.54, 0.61, 0.75, 0.43, 0.9, 0.82, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_012', 1, 449, 838, 797, 608, 670, 1049, 150, 1021, 705, 786, 0, 19, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_013', 'Loft T5 em Boavista', 'Porto • Boavista', 'Rua de Santa Catarina, 114, Porto', 214769, '5 quartos • 2 wc • 163 m2', 'Imóvel T5 em Porto • Boavista.', 'listing_type: loft
typology: T5
location: porto • boavista
neighborhood_profile: residencial familiar
audience_intents: família
lifestyle: equilibrado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: acesso simples
condition: moderno', 5, 2, 163, 2018, 1, 80, 250, 'A', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','acesso simples'], ARRAY['/uploads/mock/listing.jpg'], 41.183547, -8.582403, 'ACTIVE', 'Arrendamento', 'Loft', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_013', 1, 0.29, 0.16, 0.78, 0.74, 0.79, 0.22, 0.24, 0.75, 0.87, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_013', 1, 99999, 256, 378, 463, 1096, 1664, 455, 215, 694, 1581, 3, 5, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_014', 'Apartamento T2 em Miragaia', 'Porto • Miragaia', 'Rua do Bonfim, 105, Porto', 583187, '2 quartos • 1 wc • 85 m2', 'Imóvel T2 em Porto • Miragaia.', 'listing_type: apartamento
typology: T2
location: porto • miragaia
neighborhood_profile: residencial familiar
audience_intents: home office parcial, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, mobilado
amenities_building: elevador, garagem
condition: precisa de obras', 2, 1, 85, 1992, 5, 69, 751, 'B+', ARRAY[]::text[], ARRAY['varanda','mobilado','elevador','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.161534, -8.640464, 'ACTIVE', 'Venda', 'Apartamento', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_014', 1, 0.07, 0.88, 0.12, 0.51, 0.51, 0.21, 0.68, 0.86, 0.77, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_014', 1, 99999, 470, 428, 866, 411, 1034, 499, 699, 573, 1496, 1, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_015', 'Moradia T3 em Antas', 'Porto • Antas', 'Rua de Cândido, 37, Porto', 382801, '3 quartos • 1 wc • 118 m2', 'Imóvel T3 em Porto • Antas.', 'listing_type: moradia
typology: T3
location: porto • antas
neighborhood_profile: residencial familiar
audience_intents: home office completo, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado, mobilado
amenities_building: elevador, arrumos
condition: moderno', 3, 1, 118, 2019, 4, 111, 888, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','mobilado','elevador','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.15186, -8.614246, 'ACTIVE', 'Venda', 'Moradia', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_015', 1, 0.47, 0.16, 0.89, 0.77, 0.81, 0.67, 0.34, 0.82, 0.59, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_015', 1, 99999, 422, 380, 764, 403, 1339, 406, 332, 819, 1017, 3, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_016', 'Estúdio T0 em Cedofeita', 'Porto • Cedofeita', 'Rua do Bonfim, 197, Porto', 829176, '0 quartos • 1 wc • 55 m2', 'Imóvel T0 em Porto • Cedofeita.', 'listing_type: estúdio
typology: T0
location: porto • cedofeita
neighborhood_profile: residencial familiar
audience_intents: estudante
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: open space, mobilado
amenities_building: elevador
condition: moderno', 0, 1, 55, 1992, 4, 117, 840, 'C', ARRAY[]::text[], ARRAY['open space','mobilado','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.146571, -8.58723, 'ACTIVE', 'Venda', 'Estúdio', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_016', 1, 0.45, 0.12, 0.75, 0.76, 0.74, 0.4, 0.27, 0.89, 0.56, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_016', 1, 99999, 630, 627, 819, 1023, 1207, 228, 532, 465, 1904, 3, 2, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_017', 'Apartamento T3 em Sé', 'Porto • Sé', 'Rua de Cedofeita, 126, Porto', 636554, '3 quartos • 1 wc • 121 m2', 'Imóvel T3 em Porto • Sé.', 'listing_type: apartamento
typology: T3
location: porto • sé
neighborhood_profile: residencial familiar
audience_intents: família com crianças, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: elevador, garagem, estacionamento, arrumos
condition: moderno', 3, 1, 121, 1995, 6, 39, 249, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','elevador','garagem','estacionamento','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.158429, -8.600079, 'ACTIVE', 'Venda', 'Apartamento', true, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_017', 1, 0.27, 0.06, 0.88, 0.77, 0.81, 0.38, 0.44, 0.56, 0.88, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_017', 1, 99999, 506, 465, 800, 419, 1029, 335, 464, 545, 918, 1, 6, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_018', 'Moradia T5 em Prelada', 'Porto • Prelada', 'Rua de Cedofeita, 223, Porto', 142394, '5 quartos • 2 wc • 174 m2', 'Imóvel T5 em Porto • Prelada.', 'listing_type: moradia
typology: T5
location: porto • prelada
neighborhood_profile: residencial familiar
audience_intents: família com crianças
lifestyle: equilibrado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado
amenities_building: elevador, arrumos
condition: moderno', 5, 2, 174, 2013, 6, 31, 491, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','elevador','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.164467, -8.627351, 'ACTIVE', 'Venda', 'Moradia', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_018', 1, 0.31, 0.11, 0.9, 0.49, 0.45, 0.71, 0.47, 0.77, 0.76, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_018', 1, 99999, 684, 340, 387, 1149, 1795, 567, 220, 845, 1057, 1, 7, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_019', 'Loft T1 em Aldoar', 'Porto • Aldoar', 'Rua do Campo Alegre, 94, Porto', 499625, '1 quartos • 1 wc • 66 m2', 'Imóvel T1 em Porto • Aldoar.', 'listing_type: loft
typology: T1
location: porto • aldoar
neighborhood_profile: residencial familiar
audience_intents: solteiro
lifestyle: equilibrado
mobility: perto de autocarro
amenities_home: ar condicionado
amenities_building: elevador, arrumos
condition: renovado', 1, 1, 66, 1994, 3, 90, 757, 'A', ARRAY[]::text[], ARRAY['ar condicionado','elevador','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.178718, -8.596908, 'ACTIVE', 'Arrendamento', 'Loft', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_019', 1, 0.8, 0.14, 0.75, 0.41, 0.52, 0.28, 0.45, 0.55, 0.53, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_019', 1, 99999, 443, 784, 862, 569, 1342, 420, 583, 516, 1904, 3, 7, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_020', 'Loft T3 em Boavista', 'Porto • Boavista', 'Rua da Boavista, 132, Porto', 802535, '3 quartos • 1 wc • 129 m2', 'Imóvel T3 em Porto • Boavista.', 'listing_type: loft
typology: T3
location: porto • boavista
neighborhood_profile: residencial familiar
audience_intents: família
lifestyle: mais calmo
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, mobilado
amenities_building: elevador, garagem, arrumos
condition: precisa de obras', 3, 1, 129, 1992, 4, 95, 888, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','mobilado','elevador','garagem','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.182365, -8.625898, 'ACTIVE', 'Arrendamento', 'Loft', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_020', 1, 0.13, 0.83, 0.1, 0.85, 0.64, 0.47, 0.56, 0.54, 0.78, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_020', 1, 99999, 302, 665, 619, 808, 1564, 374, 679, 762, 1047, 1, 3, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_021', 'Loft T2 em Prelada', 'Porto • Prelada', 'Rua de Cedofeita, 90, Porto', 173945, '2 quartos • 1 wc • 98 m2', 'Imóvel T2 em Porto • Prelada.', 'listing_type: loft
typology: T2
location: porto • prelada
neighborhood_profile: residencial familiar
audience_intents: home office parcial
lifestyle: equilibrado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda
amenities_building: elevador, garagem, estacionamento
condition: renovado', 2, 1, 98, 2011, 7, 61, 764, 'B+', ARRAY[]::text[], ARRAY['varanda','elevador','garagem','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.161338, -8.606791, 'ACTIVE', 'Arrendamento', 'Loft', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_021', 1, 0.77, 0.19, 0.56, 0.65, 0.7, 0.45, 0.72, 0.88, 0.67, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_021', 1, 99999, 232, 473, 321, 1002, 1934, 267, 375, 307, 945, 3, 7, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_022', 'Moradia T4 em Paranhos', 'Porto • Paranhos', 'Rua do Bonfim, 226, Porto', 540252, '4 quartos • 2 wc • 141 m2', 'Imóvel T4 em Porto • Paranhos.', 'listing_type: moradia
typology: T4
location: porto • paranhos
neighborhood_profile: residencial familiar
audience_intents: família com crianças
lifestyle: equilibrado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: elevador
condition: renovado', 4, 2, 141, 1999, 7, 33, 295, 'A', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.167813, -8.650809, 'ACTIVE', 'Arrendamento', 'Moradia', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_022', 1, 0.89, 0.09, 0.76, 0.48, 0.72, 0.39, 0.4, 0.5, 0.85, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_022', 1, 99999, 230, 417, 369, 432, 1476, 186, 676, 543, 1370, 3, 5, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_023', 'Estúdio T1 em Foz', 'Porto • Foz', 'Rua do Bonfim, 89, Porto', 748437, '1 quartos • 1 wc • 72 m2', 'Imóvel T1 em Porto • Foz.', 'listing_type: estúdio
typology: T1
location: porto • foz
neighborhood_profile: residencial familiar
audience_intents: solteiro, pet-friendly
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: open space
amenities_building: elevador, garagem, estacionamento
condition: moderno', 1, 1, 72, 2016, 7, 32, 157, 'B', ARRAY[]::text[], ARRAY['open space','elevador','garagem','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.17608, -8.597853, 'ACTIVE', 'Arrendamento', 'Estúdio', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_023', 1, 0.26, 0.13, 0.78, 0.56, 0.45, 0.61, 0.56, 0.71, 0.62, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_023', 1, 99999, 309, 576, 435, 1140, 1969, 445, 634, 548, 1768, 2, 3, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_024', 'Duplex T2 em Paranhos', 'Porto • Paranhos', 'Rua de Domingos Sequeira, 137, Porto', 768151, '2 quartos • 1 wc • 89 m2', 'Imóvel T2 em Porto • Paranhos.', 'listing_type: duplex
typology: T2
location: porto • paranhos
neighborhood_profile: residencial familiar
audience_intents: home office parcial, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, open space
amenities_building: elevador
condition: renovado', 2, 1, 89, 2006, 4, 83, 856, 'B+', ARRAY[]::text[], ARRAY['varanda','open space','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.177351, -8.645944, 'ACTIVE', 'Arrendamento', 'Duplex', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_024', 1, 0.82, 0.1, 0.57, 0.59, 0.58, 0.58, 0.37, 0.66, 0.89, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_024', 1, 99999, 248, 349, 741, 762, 1667, 360, 628, 355, 1001, 1, 5, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_025', 'Apartamento T2 em Antas', 'Porto • Antas', 'Rua de Serpa Pinto, 200, Porto', 711119, '2 quartos • 1 wc • 92 m2', 'Imóvel T2 em Porto • Antas.', 'listing_type: apartamento
typology: T2
location: porto • antas
neighborhood_profile: zona urbana ativa
audience_intents: casal
lifestyle: mais animado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, ar condicionado
amenities_building: elevador, garagem
condition: moderno', 2, 1, 92, 2017, 6, 99, 609, 'D', ARRAY[]::text[], ARRAY['varanda','ar condicionado','elevador','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.156976, -8.633355, 'ACTIVE', 'Venda', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_025', 1, 0.23, 0.09, 0.73, 0.48, 0.47, 0.66, 0.25, 0.88, 0.75, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_025', 1, 1145, 1094, 609, 311, 454, 792, 147, 1049, 379, 987, 1, 23, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_026', 'Loft T2 em Bonfim', 'Porto • Bonfim', 'Rua de Cândido, 123, Porto', 754394, '2 quartos • 1 wc • 95 m2', 'Imóvel T2 em Porto • Bonfim.', 'listing_type: loft
typology: T2
location: porto • bonfim
neighborhood_profile: zona urbana ativa
audience_intents: casal, pet-friendly
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, ar condicionado, open space
amenities_building: garagem
condition: moderno', 2, 1, 95, 2010, 2, 85, 663, 'B', ARRAY[]::text[], ARRAY['varanda','ar condicionado','open space','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.171569, -8.596294, 'ACTIVE', 'Venda', 'Loft', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_026', 1, 0.38, 0.11, 0.72, 0.66, 0.83, 0.64, 0.22, 0.86, 0.73, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_026', 1, 685, 1347, 327, 277, 653, 600, 75, 1167, 426, 730, 0, 25, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_027', 'Apartamento T2 em Campanhã', 'Porto • Campanhã', 'Rua de Gomes, 122, Porto', 486813, '2 quartos • 1 wc • 95 m2', 'Imóvel T2 em Porto • Campanhã.', 'listing_type: apartamento
typology: T2
location: porto • campanhã
neighborhood_profile: zona urbana ativa
audience_intents: home office parcial, pet-friendly
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, ar condicionado, open space
amenities_building: garagem
condition: renovado', 2, 1, 95, 1995, 2, 64, 821, 'C', ARRAY[]::text[], ARRAY['varanda','ar condicionado','open space','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.166203, -8.611216, 'ACTIVE', 'Arrendamento', 'Apartamento', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_027', 1, 0.76, 0.09, 0.72, 0.73, 0.7, 0.74, 0.72, 0.63, 0.73, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_027', 1, 570, 1232, 448, 692, 418, 1221, 80, 668, 344, 704, 1, 26, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_028', 'Duplex T3 em Ramalde', 'Porto • Ramalde', 'Avenida da Boavista, 175, Porto', 515019, '3 quartos • 1 wc • 112 m2', 'Imóvel T3 em Porto • Ramalde.', 'listing_type: duplex
typology: T3
location: porto • ramalde
neighborhood_profile: zona urbana ativa
audience_intents: família, pet-friendly
lifestyle: mais animado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado, open space
amenities_building: elevador
condition: precisa de obras', 3, 1, 112, 2009, 6, 44, 316, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','open space','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.173523, -8.619321, 'ACTIVE', 'Venda', 'Duplex', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_028', 1, 0.18, 0.72, 0.07, 0.75, 0.78, 0.73, 0.22, 0.63, 0.81, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_028', 1, 865, 984, 416, 769, 877, 1396, 129, 694, 301, 1145, 0, 36, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_029', 'Loft T5 em Lordelo', 'Porto • Lordelo', 'Rua do Campo Alegre, 123, Porto', 623935, '5 quartos • 2 wc • 165 m2', 'Imóvel T5 em Porto • Lordelo.', 'listing_type: loft
typology: T5
location: porto • lordelo
neighborhood_profile: zona urbana ativa
audience_intents: família com crianças, pet-friendly
lifestyle: mais animado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado, open space
amenities_building: arrumos
condition: moderno', 5, 2, 165, 2018, 0, 72, 717, 'A', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','open space','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.17053, -8.599809, 'ACTIVE', 'Venda', 'Loft', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_029', 1, 0.43, 0.17, 0.79, 0.63, 0.59, 0.3, 0.32, 0.74, 0.85, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_029', 1, 1153, 524, 582, 521, 258, 502, 349, 988, 407, 1787, 0, 19, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_030', 'Apartamento T0 em Sé', 'Porto • Sé', 'Rua de Gomes, 241, Porto', 849884, '0 quartos • 1 wc • 38 m2', 'Imóvel T0 em Porto • Sé.', 'listing_type: apartamento
typology: T0
location: porto • sé
neighborhood_profile: zona urbana ativa
audience_intents: solteiro
lifestyle: mais animado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: open space
amenities_building: garagem, estacionamento, arrumos
condition: renovado', 0, 1, 38, 2008, 1, 42, 872, 'C', ARRAY[]::text[], ARRAY['open space','garagem','estacionamento','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.165668, -8.593516, 'ACTIVE', 'Arrendamento', 'Apartamento', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_030', 1, 0.9, 0.05, 0.64, 0.82, 0.78, 0.59, 0.67, 0.56, 0.61, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_030', 1, 920, 564, 635, 390, 270, 539, 395, 1382, 270, 1526, 0, 36, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_031', 'Moradia T3 em Ramalde', 'Porto • Ramalde', 'Rua de João, 38, Porto', 190966, '3 quartos • 1 wc • 112 m2', 'Imóvel T3 em Porto • Ramalde.', 'listing_type: moradia
typology: T3
location: porto • ramalde
neighborhood_profile: zona urbana ativa
audience_intents: família
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado
amenities_building: elevador, estacionamento
condition: renovado', 3, 1, 112, 1991, 4, 92, 707, 'D', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.178809, -8.640989, 'ACTIVE', 'Venda', 'Moradia', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_031', 1, 0.83, 0.07, 0.61, 0.59, 0.68, 0.34, 0.45, 0.77, 0.53, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_031', 1, 652, 481, 517, 283, 629, 1470, 211, 1457, 283, 1118, 1, 25, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_032', 'Apartamento T1 em Antas', 'Porto • Antas', 'Rua do Bonfim, 74, Porto', 599911, '1 quartos • 1 wc • 60 m2', 'Imóvel T1 em Porto • Antas.', 'listing_type: apartamento
typology: T1
location: porto • antas
neighborhood_profile: zona urbana ativa
audience_intents: solteiro
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, walkable para tarefas diárias
amenities_home: ar condicionado
amenities_building: elevador
condition: precisa de obras', 1, 1, 60, 2014, 7, 29, 450, 'B', ARRAY[]::text[], ARRAY['ar condicionado','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.177366, -8.631432, 'ACTIVE', 'Arrendamento', 'Apartamento', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_032', 1, 0.17, 0.81, 0.08, 0.75, 0.61, 0.62, 0.58, 0.82, 0.53, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_032', 1, 671, 1210, 267, 507, 668, 1047, 87, 509, 384, 1972, 0, 20, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_033', 'Loft T4 em Vitória', 'Porto • Vitória', 'Rua de Cândido, 74, Porto', 751718, '4 quartos • 2 wc • 136 m2', 'Imóvel T4 em Porto • Vitória.', 'listing_type: loft
typology: T4
location: porto • vitória
neighborhood_profile: zona urbana ativa
audience_intents: família com crianças, pet-friendly
lifestyle: mais animado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado
amenities_building: elevador, garagem, estacionamento
condition: moderno', 4, 2, 136, 2010, 4, 48, 708, 'B+', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','elevador','garagem','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.141831, -8.608248, 'ACTIVE', 'Arrendamento', 'Loft', true, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_033', 1, 0.32, 0.2, 0.88, 0.62, 0.62, 0.75, 0.51, 0.82, 0.79, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_033', 1, 950, 836, 459, 471, 335, 1114, 85, 1400, 275, 1456, 1, 23, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_034', 'Loft T0 em Prelada', 'Porto • Prelada', 'Rua do Bolhão, 186, Porto', 714799, '0 quartos • 1 wc • 44 m2', 'Imóvel T0 em Porto • Prelada.', 'listing_type: loft
typology: T0
location: porto • prelada
neighborhood_profile: zona urbana ativa
audience_intents: estudante
lifestyle: mais animado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: essencial
amenities_building: elevador, estacionamento
condition: moderno', 0, 1, 44, 2009, 7, 29, 769, 'B', ARRAY[]::text[], ARRAY['essencial','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.162195, -8.62423, 'ACTIVE', 'Venda', 'Loft', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_034', 1, 0.25, 0.05, 0.85, 0.78, 0.71, 0.46, 0.28, 0.59, 0.76, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_034', 1, 848, 1019, 513, 741, 208, 1013, 389, 606, 599, 975, 1, 21, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_035', 'Moradia T3 em Campo Alegre', 'Porto • Campo Alegre', 'Rua do Bonfim, 111, Porto', 455112, '3 quartos • 1 wc • 121 m2', 'Imóvel T3 em Porto • Campo Alegre.', 'listing_type: moradia
typology: T3
location: porto • campo alegre
neighborhood_profile: zona urbana ativa
audience_intents: família
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado, open space
amenities_building: estacionamento
condition: renovado', 3, 1, 121, 2018, 1, 110, 505, 'A', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','open space','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.155719, -8.637705, 'ACTIVE', 'Venda', 'Moradia', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_035', 1, 0.84, 0.2, 0.72, 0.49, 0.46, 0.24, 0.3, 0.79, 0.9, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_035', 1, 509, 718, 339, 488, 819, 831, 225, 708, 501, 1998, 1, 34, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_036', 'Duplex T3 em Campo Alegre', 'Porto • Campo Alegre', 'Rua do Campo Alegre, 41, Porto', 833145, '3 quartos • 1 wc • 119 m2', 'Imóvel T3 em Porto • Campo Alegre.', 'listing_type: duplex
typology: T3
location: porto • campo alegre
neighborhood_profile: zona urbana ativa
audience_intents: família
lifestyle: mais animado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, open space
amenities_building: garagem
condition: renovado', 3, 1, 119, 2000, 2, 91, 502, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','open space','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.189257, -8.596635, 'ACTIVE', 'Venda', 'Duplex', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_036', 1, 0.8, 0.16, 0.8, 0.64, 0.75, 0.69, 0.24, 0.89, 0.76, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_036', 1, 900, 914, 663, 252, 294, 1267, 191, 545, 151, 1383, 0, 38, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_037', 'Estúdio T1 em Campo Alegre', 'Porto • Campo Alegre', 'Rua da Boavista, 222, Porto', 774813, '1 quartos • 1 wc • 80 m2', 'Imóvel T1 em Porto • Campo Alegre.', 'listing_type: estúdio
typology: T1
location: porto • campo alegre
neighborhood_profile: zona urbana ativa
audience_intents: solteiro, pet-friendly
lifestyle: mais animado
mobility: perto de metro, perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: ar condicionado
amenities_building: acesso simples
condition: precisa de obras', 1, 1, 80, 2001, 2, 117, 769, 'B+', ARRAY[]::text[], ARRAY['ar condicionado','acesso simples'], ARRAY['/uploads/mock/listing.jpg'], 41.146208, -8.647759, 'ACTIVE', 'Venda', 'Estúdio', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_037', 1, 0.19, 0.74, 0.09, 0.68, 0.68, 0.26, 0.58, 0.74, 0.73, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_037', 1, 668, 730, 579, 652, 764, 1275, 337, 509, 207, 854, 0, 35, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_038', 'Duplex T2 em Aldoar', 'Porto • Aldoar', 'Rua de João, 168, Porto', 659995, '2 quartos • 1 wc • 85 m2', 'Imóvel T2 em Porto • Aldoar.', 'listing_type: duplex
typology: T2
location: porto • aldoar
neighborhood_profile: zona calma com espaços verdes
audience_intents: home office parcial
lifestyle: mais calmo
mobility: perto de autocarro
amenities_home: varanda
amenities_building: acesso simples
condition: renovado', 2, 1, 85, 1995, 0, 96, 258, 'B+', ARRAY[]::text[], ARRAY['varanda','acesso simples'], ARRAY['/uploads/mock/listing.jpg'], 41.17195, -8.620157, 'ACTIVE', 'Arrendamento', 'Duplex', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_038', 1, 0.81, 0.1, 0.67, 0.46, 0.79, 0.39, 0.79, 0.64, 0.66, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_038', 1, 736, 1354, 778, 996, 1165, 1203, 590, 830, 542, 1631, 3, 0, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_039', 'Apartamento T3 em Cedofeita', 'Porto • Cedofeita', 'Rua de Serpa Pinto, 108, Porto', 825188, '3 quartos • 1 wc • 124 m2', 'Imóvel T3 em Porto • Cedofeita.', 'listing_type: apartamento
typology: T3
location: porto • cedofeita
neighborhood_profile: zona calma com espaços verdes
audience_intents: família
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: garagem, estacionamento
condition: moderno', 3, 1, 124, 2005, 2, 85, 442, 'D', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','garagem','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.183208, -8.626549, 'ACTIVE', 'Arrendamento', 'Apartamento', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_039', 1, 0.23, 0.11, 0.8, 0.61, 0.51, 0.55, 0.23, 0.61, 0.74, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_039', 1, 1066, 715, 655, 505, 962, 2497, 566, 1335, 658, 2895, 2, 1, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_040', 'Estúdio T1 em Lordelo', 'Porto • Lordelo', 'Rua da Boavista, 112, Porto', 263693, '1 quartos • 1 wc • 64 m2', 'Imóvel T1 em Porto • Lordelo.', 'listing_type: estúdio
typology: T1
location: porto • lordelo
neighborhood_profile: zona calma com espaços verdes
audience_intents: estudante, pet-friendly
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: open space
amenities_building: elevador, estacionamento
condition: renovado', 1, 1, 64, 2006, 5, 116, 491, 'C', ARRAY[]::text[], ARRAY['open space','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.142558, -8.615055, 'ACTIVE', 'Venda', 'Estúdio', true, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_040', 1, 0.9, 0.17, 0.65, 0.55, 0.82, 0.65, 0.32, 0.7, 0.7, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_040', 1, 1519, 1330, 581, 822, 625, 1267, 490, 1501, 921, 2642, 2, 2, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_041', 'Loft T0 em Massarelos', 'Porto • Massarelos', 'Rua do Bolhão, 110, Porto', 726574, '0 quartos • 1 wc • 51 m2', 'Imóvel T0 em Porto • Massarelos.', 'listing_type: loft
typology: T0
location: porto • massarelos
neighborhood_profile: zona calma com espaços verdes
audience_intents: estudante
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: essencial
amenities_building: elevador
condition: precisa de obras', 0, 1, 51, 1998, 5, 98, 383, 'A', ARRAY[]::text[], ARRAY['essencial','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.189531, -8.600854, 'ACTIVE', 'Venda', 'Loft', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_041', 1, 0.07, 0.77, 0.11, 0.54, 0.8, 0.72, 0.58, 0.74, 0.61, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_041', 1, 863, 1306, 510, 791, 639, 1863, 377, 904, 971, 1716, 3, 1, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_042', 'Moradia T4 em Cedofeita', 'Porto • Cedofeita', 'Rua de Cedofeita, 58, Porto', 833813, '4 quartos • 2 wc • 155 m2', 'Imóvel T4 em Porto • Cedofeita.', 'listing_type: moradia
typology: T4
location: porto • cedofeita
neighborhood_profile: zona calma com espaços verdes
audience_intents: família
lifestyle: equilibrado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, open space
amenities_building: acesso simples
condition: moderno', 4, 2, 155, 2014, 2, 107, 859, 'B+', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','open space','acesso simples'], ARRAY['/uploads/mock/listing.jpg'], 41.140947, -8.634905, 'ACTIVE', 'Venda', 'Moradia', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_042', 1, 0.37, 0.2, 0.8, 0.62, 0.57, 0.77, 0.48, 0.71, 0.72, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_042', 1, 928, 524, 597, 808, 936, 1470, 221, 1491, 785, 1719, 4, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_043', 'Apartamento T1 em Miragaia', 'Porto • Miragaia', 'Rua de Serpa Pinto, 190, Porto', 344381, '1 quartos • 1 wc • 67 m2', 'Imóvel T1 em Porto • Miragaia.', 'listing_type: apartamento
typology: T1
location: porto • miragaia
neighborhood_profile: zona calma com espaços verdes
audience_intents: estudante
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: essencial
amenities_building: elevador, estacionamento
condition: moderno', 1, 1, 67, 2007, 4, 50, 701, 'B+', ARRAY[]::text[], ARRAY['essencial','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.150364, -8.603601, 'ACTIVE', 'Venda', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_043', 1, 0.3, 0.17, 0.78, 0.47, 0.42, 0.77, 0.25, 0.87, 0.76, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_043', 1, 1039, 1461, 428, 518, 867, 1265, 421, 739, 611, 2221, 4, 2, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_044', 'Moradia T2 em Cedofeita', 'Porto • Cedofeita', 'Rua do Campo Alegre, 173, Porto', 159110, '2 quartos • 1 wc • 89 m2', 'Imóvel T2 em Porto • Cedofeita.', 'listing_type: moradia
typology: T2
location: porto • cedofeita
neighborhood_profile: zona calma com espaços verdes
audience_intents: home office parcial
lifestyle: mais calmo
mobility: perto de autocarro
amenities_home: varanda, open space
amenities_building: elevador, garagem
condition: moderno', 2, 1, 89, 1996, 3, 47, 577, 'B', ARRAY[]::text[], ARRAY['varanda','open space','elevador','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.151642, -8.651984, 'ACTIVE', 'Venda', 'Moradia', true, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_044', 1, 0.34, 0.08, 0.88, 0.83, 0.54, 0.59, 0.74, 0.54, 0.73, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_044', 1, 1446, 1305, 721, 846, 1220, 1947, 268, 1094, 1090, 1389, 3, 0, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_045', 'Duplex T2 em Cedofeita', 'Porto • Cedofeita', 'Rua de Domingos Sequeira, 86, Porto', 789752, '2 quartos • 1 wc • 97 m2', 'Imóvel T2 em Porto • Cedofeita.', 'listing_type: duplex
typology: T2
location: porto • cedofeita
neighborhood_profile: zona calma com espaços verdes
audience_intents: home office parcial, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro, acesso fácil a vias rápidas, walkable para tarefas diárias
amenities_home: varanda, ar condicionado
amenities_building: acesso simples
condition: renovado', 2, 1, 97, 2021, 2, 76, 587, 'D', ARRAY[]::text[], ARRAY['varanda','ar condicionado','acesso simples'], ARRAY['/uploads/mock/listing.jpg'], 41.168398, -8.651416, 'ACTIVE', 'Arrendamento', 'Duplex', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_045', 1, 0.77, 0.12, 0.59, 0.52, 0.48, 0.64, 0.67, 0.73, 0.8, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_045', 1, 1425, 946, 401, 932, 1151, 2306, 351, 1072, 941, 1143, 3, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_046', 'Loft T3 em Massarelos', 'Porto • Massarelos', 'Rua do Campo Alegre, 11, Porto', 764481, '3 quartos • 1 wc • 113 m2', 'Imóvel T3 em Porto • Massarelos.', 'listing_type: loft
typology: T3
location: porto • massarelos
neighborhood_profile: zona calma com espaços verdes
audience_intents: família com crianças, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada
amenities_building: garagem
condition: precisa de obras', 3, 1, 113, 2001, 2, 53, 374, 'B', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','garagem'], ARRAY['/uploads/mock/listing.jpg'], 41.153039, -8.641158, 'ACTIVE', 'Arrendamento', 'Loft', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_046', 1, 0.1, 0.72, 0.11, 0.63, 0.8, 0.62, 0.39, 0.55, 0.87, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_046', 1, 1021, 1179, 527, 707, 1119, 1533, 568, 1034, 912, 2427, 3, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_047', 'Loft T2 em Vitória', 'Porto • Vitória', 'Rua de Costa Cabral, 205, Porto', 258353, '2 quartos • 1 wc • 104 m2', 'Imóvel T2 em Porto • Vitória.', 'listing_type: loft
typology: T2
location: porto • vitória
neighborhood_profile: zona calma com espaços verdes
audience_intents: casal, pet-friendly
lifestyle: equilibrado
mobility: perto de autocarro
amenities_home: varanda
amenities_building: elevador, estacionamento
condition: renovado', 2, 1, 104, 2013, 6, 90, 575, 'C', ARRAY[]::text[], ARRAY['varanda','elevador','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.152373, -8.599621, 'ACTIVE', 'Venda', 'Loft', false, true, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_047', 1, 0.83, 0.18, 0.59, 0.6, 0.71, 0.63, 0.49, 0.86, 0.68, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_047', 1, 830, 696, 830, 788, 1293, 2432, 328, 1330, 1082, 1616, 4, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_048', 'Duplex T4 em Boavista', 'Porto • Boavista', 'Rua de Costa Cabral, 158, Porto', 813939, '4 quartos • 2 wc • 144 m2', 'Imóvel T4 em Porto • Boavista.', 'listing_type: duplex
typology: T4
location: porto • boavista
neighborhood_profile: zona calma com espaços verdes
audience_intents: home office completo
lifestyle: equilibrado
mobility: perto de autocarro
amenities_home: varanda, cozinha equipada, ar condicionado
amenities_building: elevador, garagem, arrumos
condition: moderno', 4, 2, 144, 1991, 6, 94, 286, 'B+', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','elevador','garagem','arrumos'], ARRAY['/uploads/mock/listing.jpg'], 41.143651, -8.626104, 'ACTIVE', 'Arrendamento', 'Duplex', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_048', 1, 0.49, 0.15, 0.85, 0.59, 0.85, 0.43, 0.72, 0.86, 0.65, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_048', 1, 1553, 500, 711, 693, 815, 1780, 479, 1176, 952, 1905, 2, 4, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_049', 'Apartamento T4 em Boavista', 'Porto • Boavista', 'Rua de Serpa Pinto, 128, Porto', 376622, '4 quartos • 2 wc • 147 m2', 'Imóvel T4 em Porto • Boavista.', 'listing_type: apartamento
typology: T4
location: porto • boavista
neighborhood_profile: zona calma com espaços verdes
audience_intents: home office completo
lifestyle: mais calmo
mobility: perto de autocarro, walkable para tarefas diárias
amenities_home: varanda, cozinha equipada, ar condicionado, open space
amenities_building: elevador, garagem, estacionamento
condition: renovado', 4, 2, 147, 1998, 3, 119, 195, 'C', ARRAY[]::text[], ARRAY['varanda','cozinha equipada','ar condicionado','open space','elevador','garagem','estacionamento'], ARRAY['/uploads/mock/listing.jpg'], 41.173675, -8.616444, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_049', 1, 0.85, 0.19, 0.7, 0.8, 0.51, 0.24, 0.56, 0.68, 0.77, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_049', 1, 1184, 1312, 573, 486, 890, 1955, 493, 795, 740, 2377, 3, 1, NOW());
INSERT INTO "Listing" (id, title, location, address, price, details, description, "aiEmbeddingText", rooms, baths, area, "yearBuilt", floor, "condoFee", imi, energy, tags, features, images, latitude, longitude, status, "offerType", "propertyType", featured, "isPetFriendly", "createdAt", "updatedAt") VALUES ('mock_porto_050', 'Apartamento T1 em Nicolau', 'Porto • Nicolau', 'Rua do Passeio Alegre, 157, Porto', 548090, '1 quartos • 1 wc • 61 m2', 'Imóvel T1 em Porto • Nicolau.', 'listing_type: apartamento
typology: T1
location: porto • nicolau
neighborhood_profile: zona calma com espaços verdes
audience_intents: estudante
lifestyle: equilibrado
mobility: walkable para tarefas diárias
amenities_home: ar condicionado
amenities_building: elevador
condition: moderno', 1, 1, 61, 1998, 4, 44, 457, 'C', ARRAY[]::text[], ARRAY['ar condicionado','elevador'], ARRAY['/uploads/mock/listing.jpg'], 41.169896, -8.606197, 'ACTIVE', 'Arrendamento', 'Apartamento', false, false, NOW(), NOW());
INSERT INTO "ListingSignals" ("listingId", v, r, nr, m, b, k, ba, os, iq, c, "updatedAt") VALUES ('mock_porto_050', 1, 0.25, 0.15, 0.85, 0.65, 0.42, 0.41, 0.59, 0.65, 0.71, NOW());
INSERT INTO "ListingPoiSummary" ("listingId", v, mt, sc, sp, ph, gy, hs, bs, cr, cm, hw, pk1, rs1, "updatedAt") VALUES ('mock_porto_050', 1, 1525, 703, 550, 425, 647, 1401, 636, 1325, 574, 1932, 4, 4, NOW());