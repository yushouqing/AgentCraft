from agent_lab_sdk.simulator import DeterministicSimulator


def test_simulator_triggers_tool_call_then_final_answer():
    scenario = {
        "rules": [
            {
                "when_has_tool": "get_order_status",
                "when_last_role": "user",
                "when_user_contains": "ORD-1001",
                "response": {
                    "reasoning_content": "Need to look up ORD-1001 via tool.",
                    "tool_calls": [
                        {
                            "id": "call_1",
                            "type": "function",
                            "function": {
                                "name": "get_order_status",
                                "arguments": '{"order_id": "ORD-1001"}',
                            },
                        }
                    ],
                },
            },
            {
                "when_last_role": "tool",
                "response": {"content": "Order ORD-1001 is Shipped."},
            },
        ],
        "fallback": {"content": "Please provide an order ID."},
    }
    sim = DeterministicSimulator(scenario)
    tools = [{"type": "function", "function": {"name": "get_order_status"}}]

    res1 = sim.complete([{"role": "user", "content": "Where is ORD-1001?"}], tools=tools)
    msg1 = res1["choices"][0]["message"]
    assert msg1["tool_calls"][0]["function"]["name"] == "get_order_status"
    assert msg1["reasoning_content"] == "Need to look up ORD-1001 via tool."

    res2 = sim.complete(
        [
            {"role": "user", "content": "Where is ORD-1001?"},
            msg1,
            {"role": "tool", "tool_call_id": "call_1", "content": '{"status": "Shipped"}'},
        ],
        tools=tools,
    )
    assert "Shipped" in res2["choices"][0]["message"]["content"]
