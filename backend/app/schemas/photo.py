from pydantic import BaseModel


class PhotoResponse(BaseModel):
    id: str
    sessionId: str
    slotIndex: int
    originalFilename: str
    mimeType: str
    fileSize: int
    imageUrl: str
    createdAt: str
    updatedAt: str
