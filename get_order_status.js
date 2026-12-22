import data from './orders.json' with { type: 'json' };

export function getOrderStatus(orderNumber) {
    const id = String(orderNumber ?? "").trim();
    if (!id) {
        return { error: "Please provide an order number" };
    }

    const order = data.orders.find((item) => item.orderNumber === id);
    if (!order) {
        return { error: "Order not found. Ask the customer to double-check the number." };
    }
    return {
        status : order.status,
        items : order.items, 
        totalAmount : order.totalAmount,
        currency : order.currency,
        shippingDate : order.shippingDate, 
        estimatedDelivery : order.estimatedDelivery, 
        deliveryDate : order.deliveryDate
    };
}
