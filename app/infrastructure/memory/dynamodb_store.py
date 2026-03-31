import boto3
import os
from boto3.dynamodb.conditions import Key
from datetime import datetime

TABLE_NAME = os.getenv("CHAT_TABLE", "ChatMessages")
REGION = os.getenv("AWS_REGION", "ap-south-1")

dynamodb = boto3.resource("dynamodb", region_name=REGION)
table = dynamodb.Table(TABLE_NAME)


def save_message(conversation_id: str, role: str, message: str):
    table.put_item(
        Item={
            "conversation_id": conversation_id,
            "timestamp": datetime.utcnow().isoformat(),
            "role": role,
            "message": message
        }
    )


def get_last_messages(conversation_id: str, limit: int = 10):
    response = table.query(
        KeyConditionExpression=Key("conversation_id").eq(conversation_id),
        ScanIndexForward=False,
        Limit=limit
    )
    return list(reversed(response.get("Items", [])))
