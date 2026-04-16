from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        # This dictionary holds the active rooms. 
        # Format: { conversation_id: [ list of active websockets ] }
        self.active_connections: dict[int, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, conversation_id: int):
        # 1. Accept the incoming connection
        await websocket.accept()
        
        # 2. If this chat room doesn't exist in our dictionary yet, create it
        if conversation_id not in self.active_connections:
            self.active_connections[conversation_id] = []
            
        # 3. Add the user's connection to the room
        self.active_connections[conversation_id].append(websocket)

    def disconnect(self, websocket: WebSocket, conversation_id: int):
        # Remove the user when they close the chat or refresh the page
        if conversation_id in self.active_connections:
            self.active_connections[conversation_id].remove(websocket)
            # Clean up empty rooms to save server memory
            if not self.active_connections[conversation_id]:
                del self.active_connections[conversation_id]

    async def broadcast(self, message_data: dict, conversation_id: int):
        # Send the JSON message to EVERYONE currently in this conversation
        if conversation_id in self.active_connections:
            for connection in self.active_connections[conversation_id]:
                await connection.send_json(message_data)

# Create a single global instance of the manager that our whole app will use
manager = ConnectionManager()