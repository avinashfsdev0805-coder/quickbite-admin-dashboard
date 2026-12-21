export interface MenuItem{
    id:number
    name:string
    price:number
    category:string
    available:boolean
    imageUrl?: string | null
}

export interface MenuItemRequest {
    name:string
    price:number
    category:string
    available:boolean
}