import { useEffect, useState } from "react";
import {io, Socket} from 'socket.io-client';

let socket: Socket | null = null;

function getSocket(): Socket{
    if(!socket){
        socket = io(`${process.env.EXPO_PUBLIC_SERVER_URL}/orders`,{
            transports: ['websocket'],
            autoConnect: false,
        });
    }
    return socket;
}

export function useOrderSocket(orderId: string | null) {
    const[orderUpdate, setOrderUpdate] = useState<Record<
    string,
    unknown>| null>(null);

    useEffect(() =>{
        if(!orderId) return;

        const s=getSocket();
        s.connect();
        s.emit('join:order', orderId);

        const handler = (data: {id?: string}) => {
            if(data.id === orderId) setOrderUpdate(data);
        };

        s.on('order:updated',handler);

        return () => {
            s.off('order:updated',handler);
            s.disconnect();
        };
    },[orderId]);
    return orderUpdate;
}
 export function useRestaurantSocket(restaurantId: string | null){
        const [orderUpdated, setOrderUpdated] =useState<Record<
        string,
        unknown
        > | null>(null);

        useEffect(() =>{
            if (!restaurantId) return;

            const s=getSocket();
            s.connect();
            s.emit('join:restaurant', restaurantId);

            const handler = (data: Record<string,unknown>) =>{
                setOrderUpdated(data);
            };

            s.on('order:updated',handler);

            return () =>{
                s.off('order:updated',handler);
                s.disconnect();
            };
        },[restaurantId]);

        return orderUpdated;
    }