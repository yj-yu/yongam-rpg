[out:json][timeout:60];
(
  nwr["building"](36.600,127.490,36.632,127.525);
  nwr["building:part"](36.600,127.490,36.632,127.525);
  way["highway"](36.600,127.490,36.632,127.525);
  node["entrance"](36.600,127.490,36.632,127.525);
  nwr["amenity"="school"](36.600,127.490,36.632,127.525);
  nwr["amenity"="kindergarten"](36.600,127.490,36.632,127.525);
  nwr["leisure"~"^(park|garden|playground|pitch|sports_centre)$"](36.600,127.490,36.632,127.525);
  nwr["landuse"](36.600,127.490,36.632,127.525);
  nwr["natural"~"^(water|wood|scrub|grassland)$"](36.600,127.490,36.632,127.525);
  nwr["waterway"](36.600,127.490,36.632,127.525);
  nwr["boundary"="administrative"](36.600,127.490,36.632,127.525);
);
(._;>;);
out meta qt;
