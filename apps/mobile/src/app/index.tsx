import { Redirect } from "expo-router";
import { useAuth } from "@/context/auth-context";
import { UserRole } from "@food-delivery/types";

export default function Index(){
    const {user, isLoading}= useAuth();

    if(isLoading) return null;

    if(!user) return <Redirect href="/login"></Redirect>;

    if(user.role === UserRole.CUSTOMER) return <Redirect href="/(customer)"></Redirect>;
    if(user.role === UserRole.RESTAURANT_OWNER) return <Redirect href="/(owner)"></Redirect>;
    if(user.role === UserRole.DRIVER) return <Redirect href="/(driver)"></Redirect>;

    return <Redirect href="/login"/>
}