// Riverside Animal Shelter: fictional demo data for the made-up town of Brookhaven.
// intakeDaysAgo keeps the demo current: the page turns it into a real intake date.
export const SHELTER = {
  name: "Riverside Animal Shelter",
  siteUrl: "https://riverside-shelter-demo.surge.sh/",
  address: "14 Mill Lane, Riverside, Brookhaven (fictional)",
  phone: "Demo shelter: no real phone line",
  hours: "Every day 10:00-18:00; owner reclaims until 17:30",
  holdDays: 5,
  serves: ["Riverside", "Old Town", "Harbour"],
  documents: [
    "Photo ID",
    "Proof the animal is yours: photos of you together, vet or vaccination records, or microchip registration",
    "A lead or carrier",
  ],
  fees: "Reclaim fee 25 (demo currency) plus 5 per day in care; waived if the animal is microchipped to you.",
  animals: [
    { id: "RAS-2041", species: "dog", colours: "tan with white chest", size: "medium", sex: "male", breedGuess: "Labrador mix", foundArea: "Old Town", microchip: "not scanned yet (scanner being repaired)", description: "Friendly tan dog with a white chest patch and a red fabric collar, no tag. Found near the Old Town market.", intakeDaysAgo: 1 },
    { id: "RAS-2038", species: "dog", colours: "black", size: "large", sex: "female", breedGuess: "Shepherd mix", foundArea: "Harbour", microchip: "none found", description: "Black shepherd-type dog, shy, wearing a chain collar.", intakeDaysAgo: 3 },
    { id: "RAS-2039", species: "cat", colours: "ginger tabby", size: "medium", sex: "male", breedGuess: "Domestic shorthair", foundArea: "Riverside", microchip: "none found", description: "Ginger tabby, very vocal, healed scratch on the left ear.", intakeDaysAgo: 2 },
    { id: "RAS-2035", species: "dog", colours: "white and brown spotted", size: "small", sex: "female", breedGuess: "Jack Russell terrier", foundArea: "Riverside", microchip: "chip found, registered owner not reachable", description: "Small white terrier with brown spots on the back.", intakeDaysAgo: 6 },
    { id: "RAS-2042", species: "rabbit", colours: "grey", size: "small", sex: "unknown", breedGuess: "Lop-eared", foundArea: "Old Town", microchip: "n/a", description: "Grey lop-eared rabbit found in a garden.", intakeDaysAgo: 0 },
  ],
};
