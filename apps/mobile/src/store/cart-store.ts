import { create } from 'zustand';
import { CartItem } from '@food-delivery/types';

interface CartStore{
    items: CartItem[],
    restaurantId: string | null;
    restaurantName: string | null;

    addItem: (item: Omit<CartItem,'quantity'>) => void;
    removeItem: (id: string) => void;
    incrementItem: (id: string) => void;
    decrementItem: (id: string) => void;
    clearCart: () => void;

    totalItems:() => number;
    totalPrice: () => number;
}

export const useCartStore = create<CartStore>((set, get) =>({
    items:[],
    restaurantId:null,
    restaurantName:null,

    addItem: (newItem) => {
        const {items, restaurantId} =get();

        if(restaurantId === newItem.restaurantId) {
            const existing = items.find((i) => i.id === newItem.id);
            if(existing){
                set({
                    items: items.map((i) =>
                    i.id === newItem.id ? {...i, quantity: i.quantity+1} : i,
                    ),
                });
            }else{
                set({items: [...items, {...newItem,quantity: 1}]});
            }
            return;
        }

        set({
            items: [{...newItem, quantity: 1}],
            restaurantId: newItem.restaurantId,
            restaurantName: newItem. restaurantName,
        });
    },


    removeItem: (id) =>
        set({items: get().items.filter((i)=> i.id !==id)}),

    incrementItem: (id) =>
        set({
            items: get().items.map((i)=>
            i.id === id ? {...i, quantity: i.quantity+1} : i,
            ),
        }),

    decrementItem: (id) => {
        const items= get().items;
        const item = items.find((i)=> i.id === id);
        if(!item) return;

        if(item.quantity === 1){
            set({items: items.filter((i)=> i.id !==id)});
        }else{
            set({
                items: items.map((i) =>
                i.id === id ? {...i, quantity: i.quantity-1} : i,
                ),
            });
        }
    },

    clearCart: () => set({ items: [], restaurantId:null, restaurantName:null }),

    totalItems: () => get().items.reduce((sum, i) => sum + i.quantity,0),

    totalPrice: () =>
        get().items.reduce(
            (sum,i) => sum + parseFloat(i.price) * i.quantity,0
        )
        

}))