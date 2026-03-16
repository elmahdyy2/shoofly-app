import { Server } from "socket.io";

const PORT = 3003;

const io = new Server(PORT, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Store connected users with their socket IDs
const connectedUsers = new Map<string, Set<string>>(); // userId -> Set of socketIds

io.on("connection", (socket) => {
  console.log(`[Notification Service] Client connected: ${socket.id}`);

  // User authentication and room joining
  socket.on("authenticate", (data: { userId: string; role: string }) => {
    const { userId, role } = data;
    
    // Store the mapping
    if (!connectedUsers.has(userId)) {
      connectedUsers.set(userId, new Set());
    }
    connectedUsers.get(userId)!.add(socket.id);
    
    // Join user's personal room
    socket.join(`user:${userId}`);
    
    // Join role-based room
    socket.join(`role:${role}`);
    
    console.log(`[Notification Service] User ${userId} (${role}) authenticated on socket ${socket.id}`);
    
    socket.emit("authenticated", { success: true });
  });

  // Handle notification sending
  socket.on("send_notification", (data: {
    userId?: string;
    role?: string;
    type: string;
    title: string;
    message: string;
    entityId?: string;
    entityType?: string;
  }) => {
    const { userId, role, type, title, message, entityId, entityType } = data;
    
    const notification = {
      type,
      title,
      message,
      entityId,
      entityType,
      timestamp: new Date().toISOString(),
    };
    
    if (userId) {
      // Send to specific user
      io.to(`user:${userId}`).emit("notification", notification);
      console.log(`[Notification Service] Notification sent to user ${userId}: ${title}`);
    } else if (role) {
      // Send to all users of a role
      io.to(`role:${role}`).emit("notification", notification);
      console.log(`[Notification Service] Notification sent to role ${role}: ${title}`);
    }
  });

  // Handle vendor new request notification (geo-fenced)
  socket.on("new_request_available", (data: {
    vendorIds: string[];
    requestId: string;
    category: string;
    preview: string;
  }) => {
    const { vendorIds, requestId, category, preview } = data;
    
    vendorIds.forEach(vendorId => {
      io.to(`user:${vendorId}`).emit("new_request", {
        type: "NEW_REQUEST",
        title: "New Bidding Opportunity",
        message: `New request in ${category} category near you`,
        requestId,
        category,
        preview,
        timestamp: new Date().toISOString(),
      });
    });
    
    console.log(`[Notification Service] New request ${requestId} notified to ${vendorIds.length} vendors`);
  });

  // Handle client offer notification
  socket.on("offers_available", (data: {
    clientId: string;
    requestId: string;
    offerCount: number;
  }) => {
    io.to(`user:${data.clientId}`).emit("offers_received", {
      type: "OFFERS_RECEIVED",
      title: "Offers Received",
      message: `You have ${data.offerCount} offers for your request`,
      requestId: data.requestId,
      timestamp: new Date().toISOString(),
    });
    
    console.log(`[Notification Service] ${data.offerCount} offers notified to client ${data.clientId}`);
  });

  // Handle bid accepted notification to vendor
  socket.on("bid_accepted", (data: {
    vendorId: string;
    requestId: string;
    bidId: string;
    price: number;
  }) => {
    io.to(`user:${data.vendorId}`).emit("bid_accepted", {
      type: "BID_ACCEPTED",
      title: "Your Offer Was Accepted!",
      message: `Congratulations! Your offer has been accepted. Please prepare the item for delivery.`,
      requestId: data.requestId,
      bidId: data.bidId,
      price: data.price,
      timestamp: new Date().toISOString(),
    });
    
    console.log(`[Notification Service] Bid acceptance notified to vendor ${data.vendorId}`);
  });

  // Handle payment confirmation
  socket.on("payment_confirmed", (data: {
    userId: string;
    requestId: string;
    amount: number;
    type: "escrow" | "payout" | "commission";
  }) => {
    const messages = {
      escrow: "Your payment has been received and held in escrow",
      payout: "Your payout has been processed",
      commission: "Commission received",
    };
    
    io.to(`user:${data.userId}`).emit("payment_update", {
      type: "PAYMENT_UPDATE",
      title: "Payment Update",
      message: messages[data.type],
      requestId: data.requestId,
      amount: data.amount,
      paymentType: data.type,
      timestamp: new Date().toISOString(),
    });
    
    console.log(`[Notification Service] Payment ${data.type} notified to user ${data.userId}`);
  });

  // Handle delivery QR code scan
  socket.on("delivery_confirmed", (data: {
    clientId: string;
    vendorId: string;
    requestId: string;
  }) => {
    // Notify client
    io.to(`user:${data.clientId}`).emit("delivery_complete", {
      type: "DELIVERY_COMPLETE",
      title: "Delivery Confirmed",
      message: "Your order has been delivered successfully!",
      requestId: data.requestId,
      timestamp: new Date().toISOString(),
    });
    
    // Notify vendor
    io.to(`user:${data.vendorId}`).emit("delivery_complete", {
      type: "DELIVERY_COMPLETE",
      title: "Delivery Confirmed",
      message: "Delivery confirmed! Funds will be released to your wallet.",
      requestId: data.requestId,
      timestamp: new Date().toISOString(),
    });
    
    console.log(`[Notification Service] Delivery confirmed for request ${data.requestId}`);
  });

  // Handle admin broadcast
  socket.on("admin_broadcast", (data: {
    role?: string;
    title: string;
    message: string;
  }) => {
    const notification = {
      type: "ADMIN_BROADCAST",
      title: data.title,
      message: data.message,
      timestamp: new Date().toISOString(),
    };
    
    if (data.role) {
      io.to(`role:${data.role}`).emit("admin_broadcast", notification);
    } else {
      // Broadcast to all
      io.emit("admin_broadcast", notification);
    }
    
    console.log(`[Notification Service] Admin broadcast: ${data.title}`);
  });

  // Handle disconnect
  socket.on("disconnect", () => {
    // Remove user from connected users map
    connectedUsers.forEach((sockets, userId) => {
      if (sockets.has(socket.id)) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          connectedUsers.delete(userId);
        }
      }
    });
    
    console.log(`[Notification Service] Client disconnected: ${socket.id}`);
  });
});

console.log(`🚀 Shoofly Notification Service running on port ${PORT}`);
