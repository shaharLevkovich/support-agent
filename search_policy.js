import { retrieve } from './retrieve-embed.js'

export async function searchPolicy(question){
    const answer = await retrieve(question); 
    if (answer.length === 0) {
        return { error: "No relevant policy sections found." };
    }
    //map because retrieve return an array
    return answer.map((chunk) => ({
        title: chunk.title,
        text: chunk.text,
    }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const question = process.argv[2] ?? "Can I return swimwear?";
  const ans = await searchPolicy(question);
  console.log("Question:", question);
  console.log("Answer:", ans);
}