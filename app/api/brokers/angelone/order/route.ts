import { NextResponse } from "next/server";
import {
  type AngelPlaceOrderPayload,
  type AngelTokens,
  angelGenerateTokens,
  angelPlaceOrder,
  angelSearchScrip,
} from "@/lib/angelone";
import {
  getBrokerCredentialsFromDb,
  upsertBrokerCredentialsInDb,
} from "@/lib/broker-db";
import type {
  CreateOrderInput,
  MarketOrder,
  OrderType,
  ProductType,
} from "@/lib/types";

function mapOrderType(
  orderType: OrderType,
): AngelPlaceOrderPayload["ordertype"] {
  switch (orderType) {
    case "MARKET":
      return "MARKET";
    case "LIMIT":
      return "LIMIT";
    case "SL":
      return "STOPLOSS_LIMIT";
    case "SL-M":
      return "STOPLOSS_MARKET";
  }
}

function mapProductType(
  product: ProductType,
  variety: AngelPlaceOrderPayload["variety"],
): AngelPlaceOrderPayload["producttype"] {
  if (variety === "ROBO") return "BO";
  switch (product) {
    case "CNC":
      return "DELIVERY";
    case "MIS":
      return "INTRADAY";
    case "NRML":
      return "CARRYFORWARD";
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CreateOrderInput> & {
      apiKey?: string;
      jwtToken?: string;
      refreshToken?: string;
    };

    const saved = await getBrokerCredentialsFromDb("angelone");
    const apiKey = body.apiKey?.trim() || saved?.apiKey?.trim();
    const initialJwt = body.jwtToken?.trim() || saved?.jwtToken?.trim();
    const refreshToken =
      body.refreshToken?.trim() || saved?.refreshToken?.trim();

    if (!apiKey || !initialJwt) {
      return NextResponse.json(
        {
          error:
            "Angel One session or API key missing in database. Please reconnect Angel One.",
        },
        { status: 401 },
      );
    }

    if (!body.symbol?.trim()) {
      return NextResponse.json(
        { error: "Stock symbol is required." },
        { status: 400 },
      );
    }

    const quantity = Number(body.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json(
        { error: "Quantity must be a positive whole number." },
        { status: 400 },
      );
    }

    let jwtToken = initialJwt;
    let refreshedTokens: AngelTokens | undefined;

    const exchange = body.exchange ?? "NSE";
    const side = body.side ?? "BUY";
    const orderType = body.orderType ?? "MARKET";
    const product: ProductType = body.product ?? "MIS";
    const validity = body.validity ?? "DAY";

    const variety: AngelPlaceOrderPayload["variety"] =
      body.variety ??
      (orderType === "SL" || orderType === "SL-M" ? "STOPLOSS" : "NORMAL");

    let tradingsymbol = body.symbol.trim().toUpperCase();
    let symboltoken = body.symboltoken?.trim() ?? "";

    // Resolve symboltoken & tradingsymbol via searchScrip if not provided
    if (!symboltoken) {
      const match = await angelSearchScrip({
        apiKey,
        jwtToken,
        exchange,
        searchscrip: tradingsymbol.replace(/-EQ$/i, ""),
      });

      if (match) {
        tradingsymbol = match.tradingsymbol;
        symboltoken = match.symboltoken;
      } else {
        return NextResponse.json(
          {
            error: `Could not auto-resolve Symbol Token for ${tradingsymbol}. Please enter the Angel One Symbol Token (e.g. 3045 for SBIN-EQ).`,
          },
          { status: 400 },
        );
      }
    }

    const payload: AngelPlaceOrderPayload = {
      variety,
      tradingsymbol,
      symboltoken,
      transactiontype: side,
      exchange,
      ordertype: mapOrderType(orderType),
      producttype: mapProductType(product, variety),
      duration: validity === "IOC" ? "IOC" : "DAY",
      price:
        body.price && Number(body.price) > 0
          ? Number(body.price).toFixed(2)
          : "0",
      ...(body.triggerPrice && Number(body.triggerPrice) > 0
        ? { triggerprice: Number(body.triggerPrice).toFixed(2) }
        : {}),
      squareoff:
        variety === "ROBO" && body.target && Number(body.target) > 0
          ? String(body.target)
          : "0",
      stoploss:
        variety === "ROBO" && body.stopLoss && Number(body.stopLoss) > 0
          ? String(body.stopLoss)
          : "0",
      quantity: String(quantity),
      scripconsent: "yes",
      ...(body.notes?.trim()
        ? { ordertag: body.notes.trim().slice(0, 19) }
        : {}),
    };

    let result;
    try {
      result = await angelPlaceOrder({ apiKey, jwtToken, payload });
    } catch (firstErr) {
      if (!refreshToken) {
        throw firstErr;
      }

      refreshedTokens = await angelGenerateTokens({
        apiKey,
        jwtToken,
        refreshToken,
      });
      jwtToken = refreshedTokens.jwtToken;
      await upsertBrokerCredentialsInDb("angelone", {
        jwtToken: refreshedTokens.jwtToken,
        refreshToken: refreshedTokens.refreshToken,
        feedToken: refreshedTokens.feedToken,
      });
      result = await angelPlaceOrder({ apiKey, jwtToken, payload });
    }

    const nowIso = new Date().toISOString();
    const order: MarketOrder = {
      id: String(result.orderid),
      uniqueOrderId: result.uniqueorderid,
      symbol: tradingsymbol,
      companyName: tradingsymbol,
      exchange,
      side,
      product,
      orderType,
      quantity,
      filledQuantity: 0,
      price: body.price ? Number(body.price) : 0,
      triggerPrice: body.triggerPrice ? Number(body.triggerPrice) : undefined,
      ltp: body.price ? Number(body.price) : 0,
      validity,
      status: "OPEN",
      brokerId: "angelone",
      brokerName: "Angel One",
      stopLoss: body.stopLoss ? Number(body.stopLoss) : undefined,
      target: body.target ? Number(body.target) : undefined,
      notes: body.notes?.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    return NextResponse.json(
      {
        order,
        angelOrder: result,
        ...(refreshedTokens ? { tokens: refreshedTokens } : {}),
      },
      { status: 201 },
    );
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to place order via Angel One.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
