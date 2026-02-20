import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { to, name, amount } = await req.json();

  const response = await fetch(
    `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to,
        type: "text",
        text: {
          body: `مرحبًا ${name} 👋
تم تسجيل القسط بقيمة ${amount} جنيه بنجاح ✅`,
        },
      }),
    }
  );

  const data = await response.json();
  return NextResponse.json(data);
}