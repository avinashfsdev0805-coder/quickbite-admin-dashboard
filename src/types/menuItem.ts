export interface MenuItem{
    id:number
    name:string
    price:number
    category:string
    available:boolean
}

export interface MenuItemRequest {
    name:string
    price:number
    category:string
    available:boolean
}