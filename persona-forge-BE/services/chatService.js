// 🆕 Now accepts modelName parameter
export const sendChatRequest = async (messages, modelName) => {
  const API_URL = "http://103.198.137.234:1234/v1/chat/completions";

  const payload = {
    model: modelName, // 🆕 Use dynamic model name instead of env variable
    messages: messages
  };

  console.log("Sending request to AI API:", JSON.stringify(payload, null, 2));

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const errorText = await res.text();
    console.error("AI API Error:", errorText);
    throw new Error("Failed to get response from AI API");
  }

  const data = await res.json();
  console.log("Received response from AI API:", JSON.stringify(data, null, 2));
  
  return data;
};