// Supabase Edge Function: send-whatsapp-invoice
// Sends an actual PDF invoice document directly to a customer's WhatsApp number
// using the Meta WhatsApp Business Cloud API.
//
// Required Supabase Function Secrets (never put these in frontend code):
//   WHATSAPP_ACCESS_TOKEN     = Meta permanent/system-user access token
//   WHATSAPP_PHONE_NUMBER_ID  = WhatsApp Business Phone Number ID
//
// Deploy with:
//   supabase functions deploy send-whatsapp-invoice

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const base64ToUint8Array = (base64: string): Uint8Array => {
  const cleaned = base64.replace(/^data:application\/pdf;base64,/, "").trim();
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");

    if (!accessToken || !phoneNumberId) {
      return new Response(
        JSON.stringify({
          error:
            "Missing WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID secrets in Supabase Edge Functions.",
          code: "MISSING_SECRETS",
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body = await req.json();
    const rawTo = String(body?.to || "").replace(/\D/g, "");
    const to = rawTo.length === 10 ? `91${rawTo}` : rawTo;
    const filename = String(body?.filename || "Arivu-Invoice.pdf").replace(
      /[^a-zA-Z0-9._-]+/g,
      "-"
    );
    const pdfBase64 = String(body?.pdfBase64 || "");
    const caption = body?.caption ? String(body.caption).slice(0, 1024) : "";

    if (!to || to.length < 10) {
      return new Response(
        JSON.stringify({ error: "Valid customer WhatsApp phone number is required." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!pdfBase64) {
      return new Response(
        JSON.stringify({ error: "PDF content (pdfBase64) is required." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const pdfBytes = base64ToUint8Array(pdfBase64);
    const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });

    // 1. Upload the PDF document to WhatsApp Cloud API Media endpoint
    const formData = new FormData();
    formData.append("messaging_product", "whatsapp");
    formData.append("type", "application/pdf");
    formData.append("file", pdfBlob, filename);

    const mediaRes = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/media`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      }
    );

    const mediaJson = await mediaRes.json();
    if (!mediaRes.ok || !mediaJson?.id) {
      return new Response(
        JSON.stringify({
          error:
            mediaJson?.error?.message || "Failed to upload invoice PDF to WhatsApp Cloud API.",
          details: mediaJson,
        }),
        {
          status: mediaRes.status || 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // 2. Send the uploaded PDF as a native WhatsApp document message
    const documentPayload: Record<string, string> = {
      id: mediaJson.id,
      filename,
    };
    if (caption) {
      documentPayload.caption = caption;
    }

    const msgRes = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "document",
          document: documentPayload,
        }),
      }
    );

    const msgJson = await msgRes.json();
    if (!msgRes.ok) {
      return new Response(
        JSON.stringify({
          error:
            msgJson?.error?.message || "Failed to send WhatsApp document message.",
          details: msgJson,
        }),
        {
          status: msgRes.status || 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        to,
        filename,
        mediaId: mediaJson.id,
        messageId: msgJson?.messages?.[0]?.id || null,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Unexpected server error.",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

