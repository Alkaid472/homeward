// Northgate Animal Care: fictional demo data for the made-up town of Brookhaven.
// intakeDaysAgo keeps the demo current: the page turns it into a real intake date.
export const SHELTER = {
  name: "Northgate Animal Care",
  siteUrl: "https://northgate-animal-care.surge.sh/",
  address: "2 Quarry Road, Northgate, Brookhaven (fictional)",
  phone: "Demo shelter: no real phone line",
  hours: "Tuesday-Sunday 11:00-19:00, closed Mondays",
  holdDays: 7,
  serves: ["Northgate", "Hillcrest", "Millbrook"],
  documents: [
    "Photo ID",
    "Proof of ownership: vet records, adoption papers, microchip registration or photos",
  ],
  fees: "Reclaim fee 30 (demo currency); first reclaim free for microchipped pets.",
  animals: [
    { id: "NAC-771", species: "dog", colours: "golden", size: "medium", sex: "male", breedGuess: "Golden retriever mix", foundArea: "Hillcrest", microchip: "none found", description: "Golden dog, no collar, a little underweight, very gentle.", intakeDaysAgo: 2 },
    { id: "NAC-768", species: "cat", colours: "black and white", size: "small", sex: "female", breedGuess: "Domestic shorthair", foundArea: "Northgate", microchip: "none found", description: "Young black and white cat with a white blaze.", intakeDaysAgo: 4 },
    { id: "NAC-765", species: "dog", colours: "brindle", size: "large", sex: "male", breedGuess: "Staffordshire mix", foundArea: "Millbrook", microchip: "chip found, owner contacted", description: "Brindle dog, waiting for owner pickup.", intakeDaysAgo: 5 },
    { id: "NAC-772", species: "cat", colours: "grey tabby", size: "medium", sex: "male", breedGuess: "Domestic longhair", foundArea: "Hillcrest", microchip: "none found", description: "Fluffy grey tabby, wearing a blue collar with a bell.", intakeDaysAgo: 1 },
  ],
};
